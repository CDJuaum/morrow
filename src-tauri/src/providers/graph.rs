use async_trait::async_trait;

use super::{Capabilities, Provider};
use crate::models::ProviderKind;

/// Microsoft Graph client. Implemented in Milestone 4.
pub struct Graph;

#[async_trait]
impl Provider for Graph {
    fn kind(&self) -> ProviderKind { ProviderKind::Outlook }
    fn capabilities(&self) -> Capabilities {
        Capabilities { multiple_labels: false, star_kind: "flag", incremental_sync: "delta" }
    }
}
