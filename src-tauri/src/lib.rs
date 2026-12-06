mod commands;
mod db;
mod error;
mod models;
mod providers;
mod secrets;
mod store;

use std::sync::{Arc, Mutex};

use tauri::Manager;

use commands::AppState;
use secrets::{database_key, KeyringStore, SecretStore};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let dir = app.path().app_data_dir()?;
            std::fs::create_dir_all(&dir)?;
            let db_path = dir.join("morrow.db");
            let secrets: Arc<dyn SecretStore> = Arc::new(KeyringStore::new("io.github.cdjuaum.morrow"));
            let key = database_key(secrets.as_ref())?;
            let conn = db::open(&db_path, &key)?;
            app.manage(AppState { db: Mutex::new(conn), secrets, db_path });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::list_accounts,
            commands::create_account,
            commands::remove_account,
            commands::list_messages,
            commands::get_setting,
            commands::set_setting,
            commands::storage_info,
            commands::provider_capabilities,
        ])
        .run(tauri::generate_context!())
        .expect("error while running Morrow");
}
