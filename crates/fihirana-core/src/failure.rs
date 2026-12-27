use serde::Serialize;
use std::fmt;

/// Nature d’un échec. Ces noms sont stables : l’interface en tire ses mots, le journal garde le détail.
#[derive(Serialize, Clone, Copy, Debug, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum FailureCode {
    /// Ce que le lecteur garde ne se lit ou ne s’écrit pas.
    Storage,
    /// Un texte de l’app manque ou ne se lit pas.
    Content,
    /// Ce qui est demandé n’existe pas.
    NotFound,
    /// La demande est mal formée.
    Request,
    Network,
    /// Ce fichier n’est pas une sauvegarde de l’app, ou il est altéré.
    Backup,
    /// Le système refuse : partage, fichier, installation.
    Device,
}

#[derive(Serialize, Clone, Debug, PartialEq, Eq)]
pub struct Failure {
    pub code: FailureCode,
    /// Pour le journal, jamais pour l’écran.
    pub detail: String,
}

impl Failure {
    pub fn new(code: FailureCode, detail: impl fmt::Display) -> Self {
        Self {
            code,
            detail: detail.to_string(),
        }
    }

    pub fn storage(detail: impl fmt::Display) -> Self {
        Self::new(FailureCode::Storage, detail)
    }

    pub fn content(detail: impl fmt::Display) -> Self {
        Self::new(FailureCode::Content, detail)
    }

    pub fn not_found(detail: impl fmt::Display) -> Self {
        Self::new(FailureCode::NotFound, detail)
    }

    pub fn request(detail: impl fmt::Display) -> Self {
        Self::new(FailureCode::Request, detail)
    }

    pub fn network(detail: impl fmt::Display) -> Self {
        Self::new(FailureCode::Network, detail)
    }

    pub fn backup(detail: impl fmt::Display) -> Self {
        Self::new(FailureCode::Backup, detail)
    }

    pub fn device(detail: impl fmt::Display) -> Self {
        Self::new(FailureCode::Device, detail)
    }
}

impl fmt::Display for Failure {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        write!(f, "{:?} : {}", self.code, self.detail)
    }
}

impl std::error::Error for Failure {}
