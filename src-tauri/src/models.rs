use serde::{Deserialize, Serialize};

use crate::error::{AppError, Result};

#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
pub enum ProviderKind {
    Gmail,
    Outlook,
}

impl ProviderKind {
    pub fn as_str(self) -> &'static str {
        match self {
            Self::Gmail => "gmail",
            Self::Outlook => "outlook",
        }
    }
    pub fn parse(s: &str) -> Result<Self> {
        match s {
            "gmail" => Ok(Self::Gmail),
            "outlook" => Ok(Self::Outlook),
            other => Err(AppError::Invalid(format!("unknown provider '{other}'"))),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Account {
    pub id: String,
    pub name: String,
    pub address: String,
    pub provider: ProviderKind,
    pub color_index: u8,
    pub sync_enabled: bool,
    pub notify: bool,
    pub notify_preview: bool,
    pub needs_reauth: bool,
}

#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct NewAccount {
    pub name: String,
    pub address: String,
    pub provider: ProviderKind,
}

/// A Gmail label or an Outlook folder. They are different concepts, so `is_label` is kept.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Folder {
    pub id: String,
    pub account_id: String,
    pub provider_id: String,
    pub name: String,
    /// inbox | sent | drafts | trash | archive | custom
    pub kind: String,
    pub is_label: bool,
}

/// List-level message record. Bodies and attachments are loaded lazily.
#[derive(Debug, Clone, Serialize, Deserialize, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct Message {
    pub id: String,
    pub account_id: String,
    pub provider_id: String,
    pub thread_id: Option<String>,
    pub folder_kind: String,
    pub from_name: String,
    pub from_address: String,
    pub to: Vec<String>,
    pub cc: Vec<String>,
    pub subject: String,
    pub snippet: String,
    pub date_ms: i64,
    pub is_read: bool,
    /// Gmail star or Outlook flag.
    pub is_starred: bool,
    pub has_attachments: bool,
}

#[derive(Debug, Clone, Default, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct MessageQuery {
    pub folder_kind: String,
    pub account_id: Option<String>,
    /// Keyset cursor: the (date_ms, id) of the last row of the previous page.
    pub after: Option<(i64, String)>,
    pub limit: Option<u32>,
}

#[derive(Debug, Serialize)]
#[serde(rename_all = "camelCase")]
pub struct StorageInfo {
    pub db_path: String,
    pub schema_version: usize,
    pub encrypted: bool,
    pub accounts: i64,
    pub messages: i64,
}
