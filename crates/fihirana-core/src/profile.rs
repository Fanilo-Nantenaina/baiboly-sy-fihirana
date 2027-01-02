use crate::lectionary::SeriesSetting;
use crate::liturgy::Voice;
use crate::moments::MomentHymns;
use crate::themes::HymnTheme;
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

impl LiturgySource {
    /// Nom de qui parle ; absent pour une prière que le livre n’attribue à personne.
    pub fn name(&self, voice: Voice) -> Option<&str> {
        match voice {
            Voice::Pastor => Some(&self.pastor),
            Voice::Assembly => Some(&self.assembly),
            Voice::All => Some(&self.all),
            Voice::Leader => Some(&self.leader),
            Voice::Rubric | Voice::Hymn | Voice::Prayer => None,
        }
    }
}

/// Cérémonie que l’Église célèbre à part de ses cultes : l’enterrement.
#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Rite {
    pub id: String,
    pub title: String,
    pub document: String,
    /// Le titre sous lequel le livre la range.
    pub group: String,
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
    /// Elle publie une méditation chaque jour.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub devotion: bool,
    /// Elle dit « Jesoa » où les textes communs écrivent « Jesosy ».
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub jesoa: bool,
    #[serde(default)]
    pub moments: Vec<MomentHymns>,
    /// Thèmes où choisir le chant de chaque place du culte.
    #[serde(default)]
    pub themes: Vec<HymnTheme>,
}

impl Profile {
    pub fn main_hymnal(&self) -> &str {
        self.hymnals.first().map_or("", String::as_str)
    }

    /// Ce que la recherche propose : ses recueils et son livre de prières.
    pub fn sources(&self) -> Vec<String> {
        self.hymnals.iter().chain([&self.id]).cloned().collect()
    }
}
