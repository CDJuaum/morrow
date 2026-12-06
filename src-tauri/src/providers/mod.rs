//! Provider abstraction. The UI and the sync engine only ever see this trait and the internal models.
//! Gmail labels vs Outlook folders and star vs flag differences are exposed through `Capabilities`,
//! not hidden. Operations default to `NotImplemented`; each provider milestone overrides them.
mod gmail;
mod graph;

use async_trait::async_trait;
use serde::Serialize;

use crate::{
    error::{AppError, Result},
    models::{Account, Folder, Message, ProviderKind},
};

#[derive(Debug, Clone, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct Capabilities {
    /// Messages can carry several labels (Gmail) vs living in exactly one folder (Outlook).
    pub multiple_labels: bool,
    /// "star" (Gmail) or "flag" (Outlook).
    pub star_kind: &'static str,
    /// "history" (Gmail historyId) or "delta" (Graph deltaLink).
    pub incremental_sync: &'static str,
}

/// One incremental sync result. `next_cursor` is persisted only after the batch is applied.
pub struct SyncBatch {
    pub upserts: Vec<Message>,
    pub deleted_provider_ids: Vec<String>,
    pub next_cursor: String,
}

pub struct Outgoing {
    pub to: Vec<String>,
    pub cc: Vec<String>,
    pub bcc: Vec<String>,
    pub subject: String,
    pub html: Option<String>,
    pub text: String,
    pub in_reply_to: Option<String>,
}

#[async_trait]
pub trait Provider: Send + Sync {
    fn kind(&self) -> ProviderKind;
    fn capabilities(&self) -> Capabilities;

    async fn list_folders(&self, _a: &Account) -> Result<Vec<Folder>> { Err(AppError::NotImplemented("list_folders")) }
    async fn sync(&self, _a: &Account, _cursor: Option<&str>) -> Result<SyncBatch> { Err(AppError::NotImplemented("sync")) }
    async fn send(&self, _a: &Account, _m: &Outgoing) -> Result<()> { Err(AppError::NotImplemented("send")) }
    async fn set_read(&self, _a: &Account, _ids: &[String], _read: bool) -> Result<()> { Err(AppError::NotImplemented("set_read")) }
    async fn set_starred(&self, _a: &Account, _ids: &[String], _starred: bool) -> Result<()> { Err(AppError::NotImplemented("set_starred")) }
    async fn archive(&self, _a: &Account, _ids: &[String]) -> Result<()> { Err(AppError::NotImplemented("archive")) }
    async fn trash(&self, _a: &Account, _ids: &[String]) -> Result<()> { Err(AppError::NotImplemented("trash")) }
}

pub fn provider_for(kind: ProviderKind) -> Box<dyn Provider> {
    match kind {
        ProviderKind::Gmail => Box::new(gmail::Gmail),
        ProviderKind::Outlook => Box::new(graph::Graph),
    }
}
