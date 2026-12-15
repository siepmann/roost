//! Everything the app keeps secret (the ThinQ token and the MQTT identity), in the OS keychain.
//!
//! macOS asks for permission per keychain item (and again whenever the app binary changes), so everything
//! lives in ONE item and is read at most once per run.

use std::sync::Mutex;

use keyring::Entry;
use serde::{Deserialize, Serialize};
use tauri::State;

use crate::error::Result;

const SERVICE: &str = "roost";
const ACCOUNT_SECRETS: &str = "secrets";
// Before the project was renamed to Roost the keychain service was "lg-control": its items are moved over.
// Even older versions kept two separate items (PAT and MQTT identity) under that service.
const OLD_SERVICE: &str = "lg-control";
const LEGACY_PAT: &str = "thinq-pat";
const LEGACY_MQTT: &str = "mqtt-identity";

fn read(service: &str, account: &str) -> Result<Option<String>> {
    match Entry::new(service, account)?.get_password() {
        Ok(t) => Ok(Some(t)),
        Err(keyring::Error::NoEntry) => Ok(None),
        Err(e) => Err(e.into()),
    }
}

fn delete(service: &str, account: &str) -> Result<()> {
    match Entry::new(service, account)?.delete_credential() {
        Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
        Err(e) => Err(e.into()),
    }
}

fn write(secrets: &Secrets) -> Result<()> {
    let raw = serde_json::to_string(secrets)?;
    Entry::new(SERVICE, ACCOUNT_SECRETS)?.set_password(&raw)?;
    Ok(())
}

#[derive(Serialize, Deserialize, Clone)]
pub struct Identity {
    pub key_pem: String,
    pub cert_pem: String,
    pub topics: Vec<String>,
}

#[derive(Serialize, Deserialize, Clone, Default)]
pub struct Secrets {
    pub pat: Option<String>,
    pub mqtt: Option<Identity>,
}

#[derive(Default)]
pub struct Store {
    cache: Mutex<Option<Secrets>>,
}

impl Store {
    pub fn get(&self) -> Result<Secrets> {
        let mut guard = self.cache.lock().unwrap();
        if let Some(s) = guard.as_ref() {
            return Ok(s.clone());
        }
        let s = match read(SERVICE, ACCOUNT_SECRETS)? {
            Some(raw) => serde_json::from_str(&raw)?,
            None => migrate_legacy()?,
        };
        *guard = Some(s.clone());
        Ok(s)
    }

    fn set(&self, s: Secrets) -> Result<()> {
        write(&s)?;
        *self.cache.lock().unwrap() = Some(s);
        Ok(())
    }

    pub fn update(&self, f: impl FnOnce(&mut Secrets)) -> Result<()> {
        let mut s = self.get()?;
        f(&mut s);
        self.set(s)
    }

    fn clear(&self) -> Result<()> {
        delete(SERVICE, ACCOUNT_SECRETS)?;
        *self.cache.lock().unwrap() = Some(Secrets::default());
        Ok(())
    }
}

fn migrate_legacy() -> Result<Secrets> {
    let s = match read(OLD_SERVICE, ACCOUNT_SECRETS)? {
        Some(raw) => serde_json::from_str(&raw)?,
        None => Secrets {
            pat: read(OLD_SERVICE, LEGACY_PAT)?,
            mqtt: read(OLD_SERVICE, LEGACY_MQTT)?.and_then(|raw| serde_json::from_str(&raw).ok()),
        },
    };
    if s.pat.is_some() || s.mqtt.is_some() {
        write(&s)?;
        for account in [ACCOUNT_SECRETS, LEGACY_PAT, LEGACY_MQTT] {
            let _ = delete(OLD_SERVICE, account);
        }
    }
    Ok(s)
}

#[tauri::command]
pub fn save_pat(store: State<Store>, token: String) -> Result<()> {
    store.update(|s| s.pat = Some(token))
}

#[tauri::command]
pub fn load_pat(store: State<Store>) -> Result<Option<String>> {
    Ok(store.get()?.pat)
}

/// Removes the token and the MQTT identity (everything this app stores).
#[tauri::command]
pub fn delete_pat(store: State<Store>) -> Result<()> {
    store.clear()
}
