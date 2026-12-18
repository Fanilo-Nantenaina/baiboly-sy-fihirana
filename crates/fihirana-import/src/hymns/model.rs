use serde::{Deserialize, Serialize};

/// Format source du dépôt Fihirana-FFPM.
#[derive(Deserialize)]
pub struct RawHymn {
    pub laharana: String,
    pub hira: Vec<RawStanza>,
}

#[derive(Deserialize, Clone)]
pub struct RawStanza {
    pub andininy: u32,
    pub tononkira: String,
    pub fiverenany: bool,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Stanza {
    pub n: u32,
    pub lines: Vec<String>,
    /// Le refrain se chante après cette strophe.
    pub refrain_after: bool,
}

#[derive(Serialize)]
pub struct Hymn {
    pub number: u32,
    pub first_line: String,
    pub stanzas: Vec<Stanza>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub refrain: Option<Vec<String>>,
}

#[derive(Serialize)]
pub struct Hymnal {
    pub id: &'static str,
    pub name: &'static str,
    pub hymns: Vec<Hymn>,
}
