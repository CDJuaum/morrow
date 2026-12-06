use async_trait::async_trait;

use super::{Capabilities, Provider};
use crate::models::ProviderKind;

/// Gmail API client. Implemented in Milestone 3.
pub struct Gmail;

#[async_trait]
impl Provider for Gmail {
    fn kind(&self) -> ProviderKind { ProviderKind::Gmail }
    fn capabilities(&self) -> Capabilities {
        Capabilities { multiple_labels: true, star_kind: "star", incremental_sync: "history" }
    }
}
