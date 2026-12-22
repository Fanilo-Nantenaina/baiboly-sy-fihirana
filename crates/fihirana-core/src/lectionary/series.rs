//! Périkopa en trois séries qui se suivent d’année en année.

use super::{DayReadings, Direction, Lectionary, NamedReading, Reading, SeriesSetting};
use crate::calendar::{self, Celebration, Date};
use serde::{Deserialize, Serialize};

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

fn named(kind: &str, reading: Reading, in_series: bool) -> NamedReading {
    NamedReading {
        kind: kind.into(),
        reading,
        absent: false,
        in_series,
    }
}

pub struct SeriesLectionary {
    sundays: Vec<Sunday>,
}

impl SeriesLectionary {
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

    fn readings(&self, celebration: Celebration, setting: SeriesSetting) -> DayReadings {
        let series = calendar::series(
            celebration.liturgical_year,
            setting.liturgical_year,
            setting.series,
        );
        let sunday = self.find(&celebration.name);
        let old_testament = sunday.and_then(|s| s.old_testament.clone()).map(|text| {
            let reading = Reading {
                reference: text,
                ..Default::default()
            };
            named("Testamenta Taloha", reading, false)
        });
        let chosen = sunday
            .and_then(|s| s.readings.iter().find(|r| r.series.contains(&series)))
            .into_iter()
            .flat_map(
                |Series {
                     epistle, gospels, ..
                 }| {
                    let gospels = gospels
                        .iter()
                        .map(|g| named("Filazantsara", g.clone(), true));
                    std::iter::once(named("Epistily", epistle.clone(), true)).chain(gospels)
                },
            );
        DayReadings {
            series,
            theme: None,
            readings: old_testament.into_iter().chain(chosen).collect(),
            notes: sunday.map(|s| s.notes.clone()).unwrap_or_default(),
            groups: sunday.map(|s| groups(&s.readings)).unwrap_or_default(),
            celebration,
        }
    }
}

impl Lectionary for SeriesLectionary {
    fn nearest(&self, from: Date, direction: Direction, setting: SeriesSetting) -> DayReadings {
        let celebration = direction
            .week(from)
            .find_map(calendar::celebration)
            .expect("un dimanche par semaine");
        self.readings(celebration, setting)
    }

    fn paired_with_hymns(&self) -> Vec<(&str, &Reading)> {
        self.sundays
            .iter()
            .flat_map(|sunday| {
                sunday.readings.iter().flat_map(|series| {
                    std::iter::once(&series.epistle)
                        .chain(&series.gospels)
                        .map(|reading| (sunday.name.as_str(), reading))
                })
            })
            .collect()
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
        let lectionary = SeriesLectionary::new(vec![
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
        assert_eq!(readings.readings[0].reading.reference, "B");
    }

    #[test]
    fn series_with_the_same_readings_are_one() {
        let Sunday { readings, .. } = sunday("Noely", ["A", "A", "A"]);
        assert_eq!(groups(&readings), [[1, 2, 3]]);
        let Sunday { readings, .. } = sunday("Paska", ["A", "B", "A"]);
        assert_eq!(groups(&readings), [vec![1, 3], vec![2]]);
    }
}
