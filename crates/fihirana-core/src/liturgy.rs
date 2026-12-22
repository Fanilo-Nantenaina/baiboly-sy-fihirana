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

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Section {
    pub title: String,
    /// Absent : la partie est dite à chaque culte.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub occasion: Option<Occasion>,
    pub steps: Vec<Step>,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Service {
    pub title: String,
    pub sections: Vec<Section>,
}
