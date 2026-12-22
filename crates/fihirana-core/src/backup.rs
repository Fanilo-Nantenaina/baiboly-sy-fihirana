use crate::repository::RepositoryResult;
use serde::{Deserialize, Serialize};
use std::path::Path;

/// Ce qu’une sauvegarde contient en plus des données : `settings` est le réglage opaque de l’interface.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct BackupInfo {
    pub created: String,
    pub settings: String,
}

pub trait BackupRepository {
    fn export(&self, to: &Path, info: &BackupInfo) -> RepositoryResult<()>;
    fn inspect(&self, from: &Path) -> RepositoryResult<BackupInfo>;
    /// Remplace les données par celles de la sauvegarde, ou les laisse intactes en cas d’échec.
    fn restore(&self, from: &Path) -> RepositoryResult<BackupInfo>;
}
