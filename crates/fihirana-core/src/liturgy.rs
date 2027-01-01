use crate::score::Tune;
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Voice {
    Rubric,
    Pastor,
    Assembly,
    All,
    Leader,
    Hymn,
    /// Prière que le livre n’attribue à personne.
    Prayer,
}

/// Passage de la Baiboly cité dans une ligne : « Jao. 3:16 ».
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Quoted {
    pub line: usize,
    pub at: usize,
    pub len: usize,
    pub query: String,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Step {
    pub voice: Voice,
    /// Celui qui répond, quand le livre le nomme : « Konfirmanda ».
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub speaker: Option<String>,
    pub sung: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub key: Option<String>,
    pub lines: Vec<String>,
    /// Rang des lignes qui décrivent un geste fait au milieu d’une parole.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub gestures: Vec<usize>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub links: Vec<Quoted>,
    /// La partition, quand le livre la donne.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub tune: Option<Tune>,
}

/// Culte où une partie est dite.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Occasion {
    Communion,
    NoCommunion,
}

/// Chant du recueil principal que le livre propose ; sans strophes nommées, il est chanté en entier.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct ProposedHymn {
    pub number: u32,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub stanzas: Vec<u32>,
}

/// Ce que le jour apporte à la liturgie, avant l’étape de rang `at`.
#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Slot {
    pub at: usize,
    /// La prière du jour est dite là.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub prayer: bool,
    /// Nature des lectures faites là.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub readings: Vec<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub hymns: Vec<ProposedHymn>,
    /// Thèmes où choisir un autre chant : voir `themes`.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub themes: Vec<String>,
}

impl Slot {
    pub fn is_sung(&self) -> bool {
        !self.prayer && self.readings.is_empty()
    }
}

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Section {
    pub title: String,
    /// Absent : la partie est dite à chaque culte.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub occasion: Option<Occasion>,
    pub steps: Vec<Step>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub slots: Vec<Slot>,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Service {
    pub title: String,
    pub sections: Vec<Section>,
}
