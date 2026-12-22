use crate::calendar::{self, Celebration, Date};
use serde::{Deserialize, Serialize};

const ALL_SERIES: usize = 3;

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Reading {
    pub reference: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    pub hymns: Vec<u32>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub hymn_ranges: Vec<[u32; 2]>,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Series {
    pub series: Vec<u8>,
    pub epistle: Reading,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub gospels: Vec<Reading>,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Sunday {
    pub name: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub old_testament: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub same_as: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub readings: Vec<Series>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub notes: Vec<String>,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct SundayReadings {
    pub celebration: Celebration,
    pub series: u8,
    pub old_testament: Option<String>,
    pub epistle: Option<Reading>,
    pub gospels: Vec<Reading>,
    pub notes: Vec<String>,
    /// Séries réunies lorsqu’elles ont les mêmes lectures.
    pub groups: Vec<Vec<u8>>,
}

impl SundayReadings {
    pub fn same_for_all(&self) -> bool {
        matches!(self.groups.as_slice(), [group] if group.len() == ALL_SERIES)
    }
}

fn groups(readings: &[Series]) -> Vec<Vec<u8>> {
    let mut groups: Vec<(&Series, Vec<u8>)> = Vec::new();
    for reading in readings {
        match groups
            .iter_mut()
            .find(|(known, _)| known.epistle == reading.epistle && known.gospels == reading.gospels)
        {
            Some((_, series)) => series.extend(&reading.series),
            None => groups.push((reading, reading.series.clone())),
        }
    }
    groups.into_iter().map(|(_, series)| series).collect()
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub struct SeriesSetting {
    pub liturgical_year: i32,
    pub series: u8,
}

#[derive(Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Direction {
    Forward,
    Backward,
}

pub struct Lectionary {
    sundays: Vec<Sunday>,
}

impl Lectionary {
    pub fn new(sundays: Vec<Sunday>) -> Self {
        Self { sundays }
    }

    fn find(&self, name: &str) -> Option<&Sunday> {
        let sunday = self.sundays.iter().find(|s| s.name == name)?;
        match &sunday.same_as {
            Some(target) if sunday.readings.is_empty() => self.find(target).or(Some(sunday)),
            _ => Some(sunday),
        }
    }

    pub fn readings(&self, celebration: Celebration, setting: SeriesSetting) -> SundayReadings {
        let series = calendar::series(
            celebration.liturgical_year,
            setting.liturgical_year,
            setting.series,
        );
        let sunday = self.find(&celebration.name);
        let chosen = sunday.and_then(|s| s.readings.iter().find(|r| r.series.contains(&series)));
        SundayReadings {
            series,
            old_testament: sunday.and_then(|s| s.old_testament.clone()),
            epistle: chosen.map(|c| c.epistle.clone()),
            gospels: chosen.map(|c| c.gospels.clone()).unwrap_or_default(),
            notes: sunday.map(|s| s.notes.clone()).unwrap_or_default(),
            groups: sunday.map(|s| groups(&s.readings)).unwrap_or_default(),
            celebration,
        }
    }

    pub fn nearest(
        &self,
        from: Date,
        direction: Direction,
        setting: SeriesSetting,
    ) -> SundayReadings {
        let celebration = match direction {
            Direction::Forward => calendar::next(from),
            Direction::Backward => calendar::previous(from),
        };
        self.readings(celebration, setting)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn reading(reference: &str) -> Reading {
        Reading {
            reference: reference.into(),
            ..Default::default()
        }
    }

    fn sunday(name: &str, epistles: [&str; 3]) -> Sunday {
        Sunday {
            name: name.into(),
            readings: epistles
                .iter()
                .enumerate()
                .map(|(i, e)| Series {
                    series: vec![i as u8 + 1],
                    epistle: reading(e),
                    gospels: vec![],
                })
                .collect(),
            ..Default::default()
        }
    }

    #[test]
    fn picks_series_and_follows_same_as() {
        let lectionary = Lectionary::new(vec![
            sunday("Alahady VI manaraka ny Epifania", ["A", "B", "C"]),
            Sunday {
                name: "Alahady XXVII manaraka ny Trinite".into(),
                same_as: Some("Alahady VI manaraka ny Epifania".into()),
                ..Default::default()
            },
        ]);
        let setting = SeriesSetting {
            liturgical_year: 2026,
            series: 1,
        };
        let celebration = Celebration {
            date: Date::new(2027, 11, 28),
            name: "Alahady XXVII manaraka ny Trinite".into(),
            liturgical_year: 2027,
        };
        let readings = lectionary.readings(celebration, setting);
        assert_eq!(readings.groups, [[1], [2], [3]]);
        assert_eq!(readings.series, 2);
        assert_eq!(readings.epistle.unwrap().reference, "B");
    }

    #[test]
    fn series_with_the_same_readings_are_one() {
        let Sunday { readings, .. } = sunday("Noely", ["A", "A", "A"]);
        assert_eq!(groups(&readings), [[1, 2, 3]]);
        let Sunday { readings, .. } = sunday("Paska", ["A", "B", "A"]);
        assert_eq!(groups(&readings), [vec![1, 3], vec![2]]);
    }
}
