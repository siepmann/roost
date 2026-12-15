mod error;
mod mqtt;
mod secrets;
mod tray;

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(mqtt::Mqtt::default())
        .manage(secrets::Store::default())
        .manage(tray::LastHide::default())
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_http::init())
        .setup(|app| {
            // Menu bar app: no Dock icon and no app switcher entry.
            #[cfg(target_os = "macos")]
            app.set_activation_policy(tauri::ActivationPolicy::Accessory);
            tray::setup(app)?;
            Ok(())
        })
        .on_window_event(tray::hide_on_blur)
        .invoke_handler(tauri::generate_handler![
            secrets::save_pat,
            secrets::load_pat,
            secrets::delete_pat,
            mqtt::mqtt_has_identity,
            mqtt::mqtt_reset_identity,
            mqtt::mqtt_make_csr,
            mqtt::mqtt_store_cert,
            mqtt::mqtt_connect,
            mqtt::mqtt_disconnect,
            tray::set_tray_labels
        ])
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
