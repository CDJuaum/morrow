use std::{path::PathBuf, sync::{Arc, Mutex}};

use rusqlite::Connection;
use tauri::State;

use crate::{
    error::{AppError, Result},
    models::{Account, Message, MessageQuery, NewAccount, ProviderKind, StorageInfo},
    providers::{provider_for, Capabilities},
    secrets::{account_token_key, SecretStore},
    store,
};

pub struct AppState {
    pub db: Mutex<Connection>,
    pub secrets: Arc<dyn SecretStore>,
    pub db_path: PathBuf,
}

impl AppState {
    fn conn(&self) -> Result<std::sync::MutexGuard<'_, Connection>> {
        self.db.lock().map_err(|_| AppError::Invalid("database lock poisoned".into()))
    }
}

#[tauri::command]
pub fn list_accounts(s: State<AppState>) -> Result<Vec<Account>> {
    store::list_accounts(&*s.conn()?)
}

/// Foundation stub: records an account row. The OAuth flow that replaces this arrives in Milestones 3/4.
/// Tokens are never accepted from, or returned to, the frontend.
#[tauri::command]
pub fn create_account(s: State<AppState>, account: NewAccount) -> Result<Account> {
    store::create_account(&*s.conn()?, &account)
}

#[tauri::command]
pub fn remove_account(s: State<AppState>, id: String) -> Result<()> {
    store::remove_account(&*s.conn()?, &id)?;
    s.secrets.delete(&account_token_key(&id))
}

#[tauri::command]
pub fn list_messages(s: State<AppState>, query: MessageQuery) -> Result<Vec<Message>> {
    store::list_messages(&*s.conn()?, &query)
}

#[tauri::command]
pub fn get_setting(s: State<AppState>, key: String) -> Result<Option<String>> {
    store::get_setting(&*s.conn()?, &key)
}

#[tauri::command]
pub fn set_setting(s: State<AppState>, key: String, value: String) -> Result<()> {
    store::set_setting(&*s.conn()?, &key, &value)
}

#[tauri::command]
pub fn storage_info(s: State<AppState>) -> Result<StorageInfo> {
    store::storage_info(&*s.conn()?, &s.db_path.display().to_string())
}

#[tauri::command]
pub fn provider_capabilities(provider: ProviderKind) -> Capabilities {
    provider_for(provider).capabilities()
}
