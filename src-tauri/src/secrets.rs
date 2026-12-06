//! Secrets live in the operating system credential store, never in the database or on disk.
use std::{collections::HashMap, sync::Mutex};

use crate::error::{AppError, Result};

pub trait SecretStore: Send + Sync {
    fn set(&self, key: &str, value: &str) -> Result<()>;
    fn get(&self, key: &str) -> Result<Option<String>>;
    fn delete(&self, key: &str) -> Result<()>;
}

pub struct KeyringStore {
    service: String,
}

impl KeyringStore {
    pub fn new(service: &str) -> Self {
        Self { service: service.into() }
    }
    fn entry(&self, key: &str) -> Result<keyring::Entry> {
        keyring::Entry::new(&self.service, key).map_err(|e| AppError::Secret(e.to_string()))
    }
}

impl SecretStore for KeyringStore {
    fn set(&self, key: &str, value: &str) -> Result<()> {
        self.entry(key)?.set_password(value).map_err(|e| AppError::Secret(e.to_string()))
    }
    fn get(&self, key: &str) -> Result<Option<String>> {
        match self.entry(key)?.get_password() {
            Ok(v) => Ok(Some(v)),
            Err(keyring::Error::NoEntry) => Ok(None),
            Err(e) => Err(AppError::Secret(e.to_string())),
        }
    }
    fn delete(&self, key: &str) -> Result<()> {
        match self.entry(key)?.delete_credential() {
            Ok(()) | Err(keyring::Error::NoEntry) => Ok(()),
            Err(e) => Err(AppError::Secret(e.to_string())),
        }
    }
}

/// For tests only.
#[derive(Default)]
pub struct MemoryStore(Mutex<HashMap<String, String>>);

impl SecretStore for MemoryStore {
    fn set(&self, key: &str, value: &str) -> Result<()> {
        self.0.lock().unwrap().insert(key.into(), value.into());
        Ok(())
    }
    fn get(&self, key: &str) -> Result<Option<String>> {
        Ok(self.0.lock().unwrap().get(key).cloned())
    }
    fn delete(&self, key: &str) -> Result<()> {
        self.0.lock().unwrap().remove(key);
        Ok(())
    }
}

pub fn account_token_key(account_id: &str) -> String {
    format!("account:{account_id}:oauth")
}

/// The database encryption key: 32 random bytes, generated once and kept in the credential store.
/// If the credential store is unavailable this fails; we never fall back to an unencrypted database.
pub fn database_key(store: &dyn SecretStore) -> Result<String> {
    if let Some(k) = store.get("database-key")? {
        return Ok(k);
    }
    let mut bytes = [0u8; 32];
    getrandom::fill(&mut bytes).map_err(|e| AppError::Secret(e.to_string()))?;
    let key = hex::encode(bytes);
    store.set("database-key", &key)?;
    Ok(key)
}

pub fn new_id(prefix: &str) -> String {
    let mut b = [0u8; 8];
    getrandom::fill(&mut b).expect("OS randomness available");
    format!("{prefix}_{}", hex::encode(b))
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn database_key_is_generated_once_and_reused() {
        let s = MemoryStore::default();
        let a = database_key(&s).unwrap();
        assert_eq!(a.len(), 64);
        assert_eq!(a, database_key(&s).unwrap());
    }

    /// Hits the real OS credential store. Run with: cargo test -- --ignored
    #[test]
    #[ignore]
    fn real_os_credential_store_round_trip() {
        let s = KeyringStore::new("io.github.cdjuaum.morrow.test");
        let k = new_id("probe");
        assert_eq!(s.get(&k).unwrap(), None);
        s.set(&k, "secret-value").unwrap();
        assert_eq!(s.get(&k).unwrap().as_deref(), Some("secret-value"));
        s.delete(&k).unwrap();
        assert_eq!(s.get(&k).unwrap(), None);
    }
}
