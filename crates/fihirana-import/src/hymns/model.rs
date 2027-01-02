use fihirana_core::model::Section;
use serde::{Deserialize, Serialize};

#[derive(Deserialize)]
pub struct RawHymn {
    #[serde(rename = "laharana")]
    pub number: String,
    #[serde(default)]
    #[serde(rename = "lohateny")]
    pub title: String,
    #[serde(default)]
    #[serde(rename = "fanamarihana")]
    pub note: Option<String>,
    #[serde(rename = "hira")]
    pub stanzas: Vec<RawStanza>,
}

#[derive(Deserialize, Clone)]
pub struct RawStanza {
    #[serde(rename = "andininy")]
    pub number: u32,
    #[serde(rename = "tononkira")]
    pub text: String,
    #[serde(rename = "fiverenany")]
    pub is_refrain: bool,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Stanza {
    pub n: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub heading: Option<String>,
    pub lines: Vec<String>,
    pub refrain_after: bool,
}

#[derive(Serialize, Clone)]
pub struct Hymn {
    pub number: u32,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub section: Option<Section>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub title: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub subtitle: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub note: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub author: Option<String>,
    pub first_line: String,
    pub stanzas: Vec<Stanza>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub refrain: Option<Vec<String>>,
    pub refrain_first: bool,
    /// Autre exemplaire d’un chant déjà donné par un recueil précédent.
    pub twin: bool,
    /// Où l’on trouve les autres exemplaires.
    #[serde(skip)]
    pub also: Vec<String>,
}

#[derive(Serialize)]
pub struct Hymnal {
    pub id: &'static str,
    pub name: &'static str,
    pub abbrev: &'static str,
    pub paged: bool,
    pub hymns: Vec<Hymn>,
}

impl Hymnal {
    pub fn naming(&self) -> fihirana_core::model::Hymnal {
        fihirana_core::model::Hymnal {
            id: self.id.into(),
            name: self.name.into(),
            abbrev: self.abbrev.into(),
            paged: self.paged,
        }
    }
}
