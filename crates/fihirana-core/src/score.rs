//! Partition en tonic sol-fa d’une parole chantée.

use serde::{Deserialize, Serialize};
use std::collections::BTreeMap;

fn is_false(value: &bool) -> bool {
    !value
}

/// La fin d’un vers telle que le chœur l’orne ; elle peut compter plus de temps que l’écrit.
#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Ending {
    /// Le premier temps de la mesure qu’elle remplace.
    pub from: usize,
    /// Pour chaque voix, ses temps.
    pub lines: BTreeMap<String, Vec<String>>,
    /// Ce qu’elle ajoute se chante plus doucement.
    #[serde(default, skip_serializing_if = "is_false")]
    pub light: bool,
    /// Pour chaque voix, les temps où elle porte l’harmonie, comptés depuis le début de la fin.
    #[serde(default, skip_serializing_if = "BTreeMap::is_empty")]
    pub strong: BTreeMap<String, Vec<usize>>,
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
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub ending: Option<Ending>,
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

impl Ending {
    /// Elle remplace la fin de sa mesure, et toutes ses voix comptent les mêmes temps, sans en perdre.
    fn is_whole(&self, beats: usize) -> bool {
        let counts: Vec<usize> = self.lines.values().map(Vec::len).collect();
        let is_sung = |(voice, at): (&String, &Vec<usize>)| {
            let line = self.lines.get(voice);
            line.is_some_and(|line| at.iter().all(|beat| *beat < line.len()))
        };
        self.from < beats
            && counts.first().is_some_and(|count| {
                self.from + count >= beats && counts.iter().all(|it| it == count)
            })
            && self.strong.iter().all(is_sung)
    }
}

impl Bar {
    fn is_whole(&self, rows: usize) -> bool {
        let beats = self.beats.chars().count();
        self.lines.len() == rows
            && self.lines.iter().all(|line| line.len() == beats)
            && self.ending.as_ref().is_none_or(|it| it.is_whole(beats))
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

#[cfg(test)]
mod tests {
    use super::*;

    fn bar(from: usize, lines: &[(&str, &[&str])]) -> Bar {
        let owned = |line: &[&str]| line.iter().map(ToString::to_string).collect();
        Bar {
            beats: " :".into(),
            lines: vec![owned(&["d", "m"])],
            ending: Some(Ending {
                from,
                lines: lines
                    .iter()
                    .map(|(voice, line)| ((*voice).into(), owned(line)))
                    .collect(),
                light: false,
                strong: BTreeMap::new(),
            }),
            ..Bar::default()
        }
    }

    #[test]
    fn a_line_end_may_last_longer_but_never_loses_a_beat() {
        assert!(bar(1, &[("S", &["m", "-", "-"]), ("T", &["d", "-", "r"])]).is_whole(1));
        assert!(!bar(1, &[("S", &["m", "-"]), ("T", &["d"])]).is_whole(1));
        assert!(!bar(0, &[("S", &["m"])]).is_whole(1));
        assert!(!bar(2, &[("S", &["m"])]).is_whole(1));
        assert!(!bar(1, &[]).is_whole(1));
    }

    #[test]
    fn a_note_stands_out_only_where_its_voice_sings() {
        let strong_at = |voice: &str, beat: usize| {
            let mut own = bar(1, &[("S", &["m", "-", "-"]), ("T", &["d", "-", "r"])]);
            let ending = own.ending.as_mut().expect("une fin");
            ending.strong.insert(voice.into(), vec![beat]);
            own.is_whole(1)
        };
        assert!(strong_at("T", 2));
        assert!(!strong_at("T", 3));
        assert!(!strong_at("B", 0));
    }
}
