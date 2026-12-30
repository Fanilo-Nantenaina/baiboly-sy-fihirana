//! Ce que le lecteur garde, écrit de la même façon sur Android et dans le navigateur.

use crate::annotations::Annotation;
use crate::plan::Plan;
use crate::shelf::{Collection, Entry};
use serde::{Deserialize, Serialize};

/// Nom de l’écriture commune, le même que dans `platform/web/backup.ts`.
pub const FORMAT: &str = "baiboly-web";
/// À augmenter avec une étape de reprise dès qu’une forme change ; un champ de plus, à côté des autres,
/// n’en demande pas.
pub const VERSION: u32 = 1;

/// Ce qu’une sauvegarde contient en plus des données : deux réglages opaques de l’interface.
#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct BackupInfo {
    pub created: String,
    pub settings: String,
    /// Cultes préparés et choix de page ; absents des sauvegardes d’avant la 0.11.0.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub choices: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Backup {
    pub format: String,
    #[serde(flatten)]
    pub info: BackupInfo,
    /// `Belongings`, écrit à part pour que l’interface le transporte sans le lire.
    pub kept: String,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
#[serde(default)]
pub struct Belongings {
    /// Absente d’avant la 0.8.0.
    pub version: u32,
    pub favorites: Vec<Entry>,
    pub history: Vec<Entry>,
    pub collections: Vec<Collection>,
    pub annotations: Vec<Annotation>,
    pub plan: Option<Plan>,
}
