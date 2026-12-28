//! Partition en tonic sol-fa d’une parole chantée.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

fn is_false(value: &bool) -> bool {
    !value
}

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Bar {
    /// Ce qui précède chaque temps : « : », « | » au temps fort du milieu, une espace au début.
    pub beats: String,
    /// Pour chaque ligne de la portée, ce que porte chaque temps.
    pub lines: Vec<Vec<String>>,
    /// Double barre à la fin.
    #[serde(default, skip_serializing_if = "is_false")]
    pub double: bool,
    /// La mesure se finit dans la suivante.
    #[serde(default, skip_serializing_if = "is_false")]
    pub open: bool,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub marks: Vec<String>,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Group {
    /// Une lettre par ligne : une voix (« S », « A », « T », « B ») ou des paroles (« w »).
    pub rows: String,
    pub bars: Vec<Bar>,
    /// Le geste à faire avant de chanter ce groupe.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cue: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Tune {
    pub key: String,
    pub time: String,
    pub mood: String,
    pub groups: Vec<Group>,
    /// Pour chaque autre strophe : ses paroles, par mesure, par ligne de paroles, par temps.
    pub verses: BTreeMap<String, Vec<Vec<Vec<String>>>>,
}

impl Bar {
    fn is_whole(&self, rows: usize) -> bool {
        let beats = self.beats.chars().count();
        self.lines.len() == rows && self.lines.iter().all(|line| line.len() == beats)
    }
}

impl Tune {
    /// Chaque ligne de chaque mesure porte tous ses temps, et chaque strophe toutes ses mesures.
    pub fn is_whole(&self) -> bool {
        let bars = self.groups.iter().map(|group| group.bars.len()).sum();
        let whole = |group: &Group| {
            let rows = group.rows.chars().count();
            group.bars.iter().all(|bar| bar.is_whole(rows))
        };
        bars > 0
            && self.groups.iter().all(whole)
            && self.verses.values().all(|words| words.len() == bars)
    }
}
