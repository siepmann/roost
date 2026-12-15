use rumqttc::tokio_rustls::rustls;
use serde::{Serialize, Serializer};

/// Everything that can go wrong in a command. It reaches the front end as its message (a string).
#[derive(Debug, thiserror::Error)]
pub enum Error {
    #[error("{0}")]
    Keychain(#[from] keyring::Error),
    #[error("stored secrets are unreadable: {0}")]
    Json(#[from] serde_json::Error),
    #[error("{0}")]
    Certificate(#[from] rcgen::Error),
    #[error("{0}")]
    Tls(#[from] rustls::Error),
    #[error("{0}")]
    Io(#[from] std::io::Error),
    #[error("no pending key: call mqtt_make_csr first")]
    NoPendingKey,
    #[error("no MQTT identity stored")]
    NoIdentity,
    #[error("no private key in identity")]
    NoPrivateKey,
}

impl Serialize for Error {
    fn serialize<S: Serializer>(&self, serializer: S) -> std::result::Result<S::Ok, S::Error> {
        serializer.serialize_str(&self.to_string())
    }
}

pub type Result<T> = std::result::Result<T, Error>;
