//! Real-time updates: the ThinQ MQTT connection. The private key never leaves Rust / the keychain.

use std::sync::{Arc, Mutex};
use std::time::Duration;

use rumqttc::tokio_rustls::rustls::{ClientConfig, RootCertStore};
use rumqttc::{AsyncClient, Event, MqttOptions, Packet, QoS, TlsConfiguration, Transport};
use tauri::{AppHandle, Emitter, State};

use crate::error::{Error, Result};
use crate::secrets::{Identity, Store};

#[derive(Default)]
pub struct Mqtt {
    pending_key: Mutex<Option<String>>,
    task: Mutex<Option<tauri::async_runtime::JoinHandle<()>>>,
}

#[tauri::command]
pub fn mqtt_has_identity(store: State<Store>) -> Result<bool> {
    Ok(store.get()?.mqtt.is_some())
}

#[tauri::command]
pub fn mqtt_reset_identity(store: State<Store>) -> Result<()> {
    store.update(|s| s.mqtt = None)
}

/// Generates a key pair and returns a PEM CSR. The key stays here until `mqtt_store_cert`.
#[tauri::command]
pub fn mqtt_make_csr(state: State<Mqtt>) -> Result<String> {
    let key = rcgen::KeyPair::generate()?;
    let mut params = rcgen::CertificateParams::new(Vec::<String>::new())?;
    params.distinguished_name = rcgen::DistinguishedName::new();
    params
        .distinguished_name
        .push(rcgen::DnType::CommonName, "lg_thinq");
    let pem = params.serialize_request(&key)?.pem()?;
    *state.pending_key.lock().unwrap() = Some(key.serialize_pem());
    Ok(pem)
}

#[tauri::command]
pub fn mqtt_store_cert(
    store: State<Store>,
    state: State<Mqtt>,
    cert_pem: String,
    topics: Vec<String>,
) -> Result<()> {
    let key_pem = state
        .pending_key
        .lock()
        .unwrap()
        .take()
        .ok_or(Error::NoPendingKey)?;
    store.update(|s| {
        s.mqtt = Some(Identity {
            key_pem,
            cert_pem,
            topics,
        })
    })
}

fn tls_config(id: &Identity) -> Result<ClientConfig> {
    let mut roots = RootCertStore::empty();
    roots.extend(webpki_roots::TLS_SERVER_ROOTS.iter().cloned());
    let certs =
        rustls_pemfile::certs(&mut id.cert_pem.as_bytes()).collect::<std::io::Result<Vec<_>>>()?;
    let key =
        rustls_pemfile::private_key(&mut id.key_pem.as_bytes())?.ok_or(Error::NoPrivateKey)?;
    // The provider is chosen explicitly: rustls 0.23 panics in `ClientConfig::builder()` when the build has
    // more than one provider enabled (here `ring` and `aws-lc-rs` both are, through other crates).
    let provider = Arc::new(rustls::crypto::aws_lc_rs::default_provider());
    Ok(ClientConfig::builder_with_provider(provider)
        .with_safe_default_protocol_versions()?
        .with_root_certificates(roots)
        .with_client_auth_cert(certs, key)?)
}

/// Connects to the ThinQ MQTT broker and emits `lg-mqtt` (payload) and `lg-mqtt-status` events.
#[tauri::command]
pub fn mqtt_connect(
    app: AppHandle,
    store: State<Store>,
    state: State<Mqtt>,
    host: String,
    port: u16,
    client_id: String,
) -> Result<()> {
    let id = store.get()?.mqtt.ok_or(Error::NoIdentity)?;
    let cfg = tls_config(&id)?;

    let mut opts = MqttOptions::new(client_id, host, port);
    opts.set_keep_alive(Duration::from_secs(60));
    opts.set_transport(Transport::tls_with_config(TlsConfiguration::Rustls(
        Arc::new(cfg),
    )));
    let (client, mut eventloop) = AsyncClient::new(opts, 32);

    if let Some(old) = state.task.lock().unwrap().take() {
        old.abort();
    }
    let handle = tauri::async_runtime::spawn(async move {
        // Back off on repeated failures (e.g. revoked token or no network): 5 s, 10 s, ... up to 5 min.
        let mut delay: u64 = 5;
        loop {
            match eventloop.poll().await {
                Ok(Event::Incoming(Packet::ConnAck(_))) => {
                    delay = 5;
                    // Clean session: (re)subscribe after every (re)connect.
                    for t in &id.topics {
                        let _ = client.subscribe(t.clone(), QoS::AtLeastOnce).await;
                    }
                    let _ = app.emit("lg-mqtt-status", "connected");
                }
                Ok(Event::Incoming(Packet::Publish(p))) => {
                    let payload = String::from_utf8_lossy(&p.payload).to_string();
                    let _ = app.emit("lg-mqtt", payload);
                }
                Ok(_) => {}
                Err(e) => {
                    let _ = app.emit("lg-mqtt-status", format!("error: {e}"));
                    sleep_secs(delay).await;
                    delay = (delay * 2).min(300);
                }
            }
        }
    });
    *state.task.lock().unwrap() = Some(handle);
    Ok(())
}

async fn sleep_secs(secs: u64) {
    tauri::async_runtime::spawn_blocking(move || std::thread::sleep(Duration::from_secs(secs)))
        .await
        .ok();
}

#[tauri::command]
pub fn mqtt_disconnect(app: AppHandle, state: State<Mqtt>) {
    if let Some(t) = state.task.lock().unwrap().take() {
        t.abort();
    }
    let _ = app.emit("lg-mqtt-status", "disconnected");
}

#[cfg(test)]
mod tests {
    use super::*;

    /// Building the TLS config must not panic: rustls 0.23 aborts if it can't pick a crypto provider.
    #[test]
    fn builds_a_tls_config_from_a_stored_identity() {
        let key = rcgen::generate_simple_self_signed(vec!["roost.test".to_string()]).unwrap();
        let id = Identity {
            key_pem: key.key_pair.serialize_pem(),
            cert_pem: key.cert.pem(),
            topics: vec![],
        };
        assert!(tls_config(&id).is_ok());
    }

    #[test]
    fn rejects_an_identity_without_a_private_key() {
        let key = rcgen::generate_simple_self_signed(vec!["roost.test".to_string()]).unwrap();
        let id = Identity {
            key_pem: String::new(),
            cert_pem: key.cert.pem(),
            topics: vec![],
        };
        assert!(tls_config(&id).is_err());
    }
}
