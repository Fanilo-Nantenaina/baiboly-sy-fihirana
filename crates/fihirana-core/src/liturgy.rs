use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Voice {
    Rubric,
    Pastor,
    Assembly,
    All,
    Leader,
    Hymn,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Step {
    pub voice: Voice,
    pub sung: bool,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub key: Option<String>,
    pub lines: Vec<String>,
}

/// Culte où une partie est dite.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Occasion {
    Communion,
    NoCommunion,
}

/// Ce que le jour apporte à la liturgie, avant l’étape de rang `at`.
#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Slot {
    pub at: usize,
    /// Nature des lectures faites là ; vide : on y chante.
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub readings: Vec<String>,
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
