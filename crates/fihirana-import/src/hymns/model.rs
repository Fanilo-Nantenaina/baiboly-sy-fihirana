use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
pub struct RawHymn {
    pub laharana: String,
    #[serde(default)]
    pub lohateny: String,
    #[serde(default)]
    pub fanamarihana: Option<String>,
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
    pub refrain_after: bool,
}

#[derive(Serialize)]
pub struct Hymn {
    pub number: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub note: Option<String>,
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
