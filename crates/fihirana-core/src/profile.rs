use crate::lectionary::SeriesSetting;
use crate::moments::MomentHymns;
use serde::{Deserialize, Serialize};

pub const DOCUMENT: &str = "profiles";

/// Façon dont l’Église fixe ses lectures.
#[derive(Serialize, Deserialize, Clone, Copy, Default, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Cycle {
    #[default]
    Series,
    Dated,
    Roman,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct LectionarySource {
    pub cycle: Cycle,
    /// « Perikopa », « Vakiteny »…
    pub title: String,
    pub document: String,
    /// Série lue une année connue : les autres années s’en déduisent.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub series: Option<SeriesSetting>,
}

/// Document de la liturgie et noms de ceux qui la disent.
#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct LiturgySource {
    pub document: String,
    pub pastor: String,
    pub assembly: String,
    /// Les deux ensemble : « Pastora sy Fiangonana », « Rehetra ».
    pub all: String,
    pub leader: String,
}

/// Cérémonie que l’Église célèbre à part de ses cultes : l’enterrement.
#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Rite {
    pub id: String,
    pub title: String,
    pub document: String,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Profile {
    pub id: String,
    pub name: String,
    pub short: String,
    /// Recueils de cette Église ; le premier est celui que désigne un numéro seul.
    pub hymnals: Vec<String>,
    pub lectionary: LectionarySource,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub liturgy: Option<LiturgySource>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub rites: Vec<Rite>,
    #[serde(default)]
    pub moments: Vec<MomentHymns>,
}

impl Profile {
    pub fn main_hymnal(&self) -> &str {
        self.hymnals.first().map_or("", String::as_str)
    }
}
