use serde::{Deserialize, Serialize};
use std::path::PathBuf;

/// Fichier de l’application à copier vers un document nommé par l’utilisateur.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Document {
    pub path: PathBuf,
    pub name: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct SharedText {
    pub text: String,
    #[serde(default)]
    pub title: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "camelCase")]
pub struct SystemBars {
    pub dark: bool,
    pub follow_system: bool,
    pub background: String,
}
