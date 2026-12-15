//! The menu bar / tray icon and the popover window that opens from it.

use std::sync::atomic::{AtomicU64, Ordering};
use std::time::{SystemTime, UNIX_EPOCH};

use tauri::{
    Manager, PhysicalPosition, Rect, Window, WindowEvent,
    image::Image,
    menu::{Menu, MenuItem},
    tray::{MouseButton, MouseButtonState, TrayIconBuilder, TrayIconEvent},
};

/// When the popover last hid itself because it lost focus. Clicking the tray icon while it is open first
/// blurs (hides) the window, then delivers the click: without this the click would immediately reopen it.
#[derive(Default)]
pub struct LastHide(AtomicU64);

fn now_ms() -> u64 {
    SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|d| d.as_millis() as u64)
        .unwrap_or(0)
}

/// A monitor as reported by tao: `[x, y, width, height]` plus its scale factor.
type Monitor = ([f64; 4], f64);

/// Where the popover's top-left corner goes, anchored to the tray icon (below it on a top menu bar, above
/// it on a bottom taskbar) and kept inside the monitor the icon is on.
///
/// Units: tao reports the tray rect and each monitor's geometry in pixels of the monitor they belong to
/// (logical points x that monitor's scale factor), and monitors may have different scales. So the monitor is
/// found by comparing raw numbers, and then, on macOS, everything is converted to points with *that* monitor's
/// scale. On Windows/Linux the numbers are already global physical pixels, and are returned as such.
///
/// `icon` is the tray icon rect `[x, y, w, h]` and `window_px` the window's size, both raw as reported.
fn place(
    icon: [f64; 4],
    window_px: (f64, f64),
    window_scale: f64,
    monitors: &[Monitor],
    mac: bool,
) -> (f64, f64) {
    let [rx, ry, rw, rh] = icon;
    let (w, h) = if mac {
        (window_px.0 / window_scale, window_px.1 / window_scale)
    } else {
        window_px
    };
    let (margin, gap) = if mac {
        (8.0, 6.0)
    } else {
        (8.0 * window_scale, 6.0 * window_scale)
    };

    let (rcx, rcy) = (rx + rw / 2.0, ry + rh / 2.0);
    let found = monitors
        .iter()
        .find(|(m, _)| rcx >= m[0] && rcx < m[0] + m[2] && rcy >= m[1] && rcy < m[1] + m[3])
        .or_else(|| monitors.first());

    // Working units: points on macOS (divide by the icon's monitor scale), raw pixels elsewhere.
    let k = if mac {
        found.map(|(_, k)| *k).unwrap_or(1.0)
    } else {
        1.0
    };
    let (ix, iy, iw, ih) = (rx / k, ry / k, rw / k, rh / k);
    let mon = found.map(|(m, _)| [m[0] / k, m[1] / k, m[2] / k, m[3] / k]);

    let mut x = ix + iw / 2.0 - w / 2.0;
    let mut y = iy + ih + gap;
    if let Some([mx, my, mw, mh]) = mon {
        x = x.clamp(mx + margin, (mx + mw - w - margin).max(mx + margin));
        if iy > my + mh / 2.0 {
            y = iy - h - gap; // tray at the bottom (Windows/Linux taskbar)
        }
        y = y.clamp(my + margin, (my + mh - h - margin).max(my + margin));
    }
    (x, y)
}

fn xy(p: tauri::Position) -> (f64, f64) {
    match p {
        tauri::Position::Physical(p) => (p.x as f64, p.y as f64),
        tauri::Position::Logical(p) => (p.x, p.y),
    }
}

fn wh(s: tauri::Size) -> (f64, f64) {
    match s {
        tauri::Size::Physical(s) => (s.width as f64, s.height as f64),
        tauri::Size::Logical(s) => (s.width, s.height),
    }
}

/// Shows the main window as a popover next to the tray icon; without a rect (the menu item), where it is.
fn show_popover(app: &tauri::AppHandle, rect: Option<Rect>) {
    let Some(win) = app.get_webview_window("main") else {
        return;
    };
    if let (Some(rect), Ok(size)) = (rect, win.outer_size()) {
        let (rx, ry) = xy(rect.position);
        let (rw, rh) = wh(rect.size);
        let monitors: Vec<Monitor> = win
            .available_monitors()
            .unwrap_or_default()
            .iter()
            .map(|m| {
                (
                    [
                        m.position().x as f64,
                        m.position().y as f64,
                        m.size().width as f64,
                        m.size().height as f64,
                    ],
                    m.scale_factor(),
                )
            })
            .collect();
        let mac = cfg!(target_os = "macos");
        let (x, y) = place(
            [rx, ry, rw, rh],
            (size.width as f64, size.height as f64),
            win.scale_factor().unwrap_or(1.0),
            &monitors,
            mac,
        );
        if mac {
            let _ = win.set_position(tauri::LogicalPosition::new(x, y));
        } else {
            let _ = win.set_position(PhysicalPosition::new(x as i32, y as i32));
        }
    }
    let _ = win.show();
    let _ = win.set_focus();
}

fn toggle_popover(app: &tauri::AppHandle, rect: Rect) {
    let Some(win) = app.get_webview_window("main") else {
        return;
    };
    if win.is_visible().unwrap_or(false) {
        let _ = win.hide();
    } else if now_ms().saturating_sub(app.state::<LastHide>().0.load(Ordering::Relaxed)) > 300 {
        show_popover(app, Some(rect));
    }
}

/// The popover closes when you click anywhere else.
pub fn hide_on_blur(window: &Window, event: &WindowEvent) {
    if let WindowEvent::Focused(false) = event
        && window.label() == "main"
        && window.is_visible().unwrap_or(false)
    {
        let _ = window.hide();
        window
            .state::<LastHide>()
            .0
            .store(now_ms(), Ordering::Relaxed);
    }
}

/// The tray menu entries, kept so the app can relabel them when the language changes.
pub struct MenuLabels {
    open: MenuItem<tauri::Wry>,
    quit: MenuItem<tauri::Wry>,
}

#[tauri::command]
pub fn set_tray_labels(
    labels: tauri::State<MenuLabels>,
    open: String,
    quit: String,
) -> tauri::Result<()> {
    labels.open.set_text(open)?;
    labels.quit.set_text(quit)?;
    Ok(())
}

pub fn setup(app: &tauri::App) -> tauri::Result<()> {
    let open = MenuItem::with_id(app, "open", "Open Roost", true, None::<&str>)?;
    let quit = MenuItem::with_id(app, "quit", "Quit", true, None::<&str>)?;
    let menu = Menu::with_items(app, &[&open, &quit])?;
    app.manage(MenuLabels { open, quit });
    TrayIconBuilder::with_id("main")
        // Monochrome glyph, drawn as a template so it follows the menu bar's light/dark appearance.
        .icon_templated(Image::from_bytes(include_bytes!("../icons/tray.png"))?)
        .tooltip("Roost")
        .menu(&menu)
        .show_menu_on_left_click(false) // left click toggles the popover, right click opens the menu
        .on_menu_event(|app, event| match event.id.as_ref() {
            "open" => show_popover(app, None),
            "quit" => app.exit(0),
            _ => {}
        })
        .on_tray_icon_event(|tray, event| {
            if let TrayIconEvent::Click {
                button: MouseButton::Left,
                button_state: MouseButtonState::Up,
                rect,
                ..
            } = event
            {
                toggle_popover(tray.app_handle(), rect);
            }
        })
        .build(app)?;
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    const WIN: (f64, f64) = (760.0, 1200.0); // 380 x 600 points at scale 2

    #[test]
    fn macos_opens_below_the_icon_and_stays_inside_the_screen() {
        // One Retina screen (scale 2); icon near the right edge of the menu bar (24 pt tall).
        let mons = [([0.0, 0.0, 3024.0, 1964.0], 2.0)];
        let (x, y) = place([2800.0, 0.0, 40.0, 48.0], WIN, 2.0, &mons, true);
        assert_eq!(x, 1512.0 - 380.0 - 8.0); // clamped to the right edge, minus the margin
        assert_eq!(y, 24.0 + 6.0); // right below the icon
    }

    #[test]
    fn macos_second_monitor_with_another_scale_uses_that_monitors_scale() {
        // Primary: scale 2. Secondary (scale 1) sits to its left, so its raw numbers are negative and can't be
        // mistaken for the primary's. (A secondary to the right has raw numbers that overlap the primary's range:
        // tao gives no way to tell them apart, so that layout may pick the primary. Known limitation.)
        let mons = [
            ([0.0, 0.0, 3024.0, 1964.0], 2.0),
            ([-1920.0, 0.0, 1920.0, 1080.0], 1.0),
        ];
        let (x, y) = place([-300.0, 0.0, 20.0, 24.0], WIN, 2.0, &mons, true);
        assert_eq!(x, -290.0 - 190.0); // centred on the icon, in the secondary's own points
        assert_eq!(y, 24.0 + 6.0);
    }

    #[test]
    fn windows_taskbar_at_the_bottom_opens_above_the_icon() {
        let mons = [([0.0, 0.0, 1920.0, 1080.0], 1.0)];
        let (x, y) = place(
            [1800.0, 1040.0, 24.0, 40.0],
            (380.0, 600.0),
            1.0,
            &mons,
            false,
        );
        assert_eq!(x, 1920.0 - 380.0 - 8.0);
        assert_eq!(y, 1040.0 - 600.0 - 6.0);
    }

    #[test]
    fn falls_back_to_the_first_monitor_when_the_icon_is_on_none() {
        let mons = [([0.0, 0.0, 1920.0, 1080.0], 1.0)];
        let (x, y) = place([-500.0, 0.0, 20.0, 24.0], (380.0, 600.0), 1.0, &mons, false);
        assert_eq!(x, 8.0); // pushed in from the left edge
        assert_eq!(y, 24.0 + 6.0);
    }
}
