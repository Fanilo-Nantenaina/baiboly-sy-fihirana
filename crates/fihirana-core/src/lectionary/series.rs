//! Périkopa en trois séries qui se suivent d’année en année.

use super::{
    CycleYear, DayOffice, DayReadings, Direction, Lectionary, NamedReading, Reading, SeriesSetting,
};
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
    #[serde(flatten)]
    pub office: DayOffice,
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
        in_series,
        ..Default::default()
    }
}

const GOSPEL: &str = "Filazantsara";
const SERMON: &str = "Toriteny";

/// Texte prêché ; un jour qui en donne deux dit lequel.
fn preached(series: &Series) -> Option<&Reading> {
    let named = |r: &&Reading| r.label.as_deref() == Some(SERMON);
    series.gospels.iter().find(named).or(series.gospels.first())
}

/// « Ny Teksta roa tsy hotorina no ifidianana » : l’évangile lu à l’autel vient des autres séries.
fn gospels(sunday: &Sunday, chosen: &Series) -> Vec<NamedReading> {
    let sermon = preached(chosen);
    let given = |r: &&Reading| r.label.as_deref() == Some(GOSPEL);
    let mut texts: Vec<Reading> = match chosen.gospels.iter().find(given) {
        Some(gospel) => vec![gospel.clone()],
        None => sunday
            .readings
            .iter()
            .filter_map(preached)
            .filter(|text| sermon.is_none_or(|sermon| sermon.reference != text.reference))
            .map(|text| Reading {
                reference: text.reference.clone(),
                ..Default::default()
            })
            .collect(),
    };
    if texts.is_empty() {
        texts.extend(sermon.map(|sermon| Reading {
            reference: sermon.reference.clone(),
            ..Default::default()
        }));
    }
    let alternative = texts.len() > 1;
    texts
        .into_iter()
        .map(|text| NamedReading {
            alternative,
            ..named(GOSPEL, text, true)
        })
        .chain(sermon.map(|sermon| named(SERMON, sermon.clone(), true)))
        .collect()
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
        let target = sunday
            .same_as
            .as_ref()
            .filter(|_| sunday.readings.is_empty());
        let mut followed = self.sundays.iter().filter(|s| !s.readings.is_empty());
        let followed = target.and_then(|target| followed.find(|s| s.name == *target));
        followed.or(Some(sunday))
    }

    fn readings(&self, celebration: Celebration, setting: SeriesSetting) -> DayReadings {
        let series = calendar::series(
            celebration.liturgical_year,
            setting.liturgical_year,
            setting.series,
        );
        let sunday = self.find(&celebration.name);
        let own = self.sundays.iter().find(|s| s.name == celebration.name);
        let office = own
            .zip(sunday)
            .map(|(own, followed)| own.office.or(&followed.office))
            .unwrap_or_default();
        let old_testament = sunday.and_then(|s| s.old_testament.clone()).map(|text| {
            let reading = Reading {
                reference: text,
                ..Default::default()
            };
            named("Testamenta Taloha", reading, false)
        });
        let chosen = sunday
            .and_then(|s| Some((s, s.readings.iter().find(|r| r.series.contains(&series))?)))
            .into_iter()
            .flat_map(|(sunday, chosen)| {
                std::iter::once(named("Epistily", chosen.epistle.clone(), true))
                    .chain(gospels(sunday, chosen))
            });
        DayReadings {
            series,
            theme: None,
            office,
            cycle: None,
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

    fn cycle(&self, liturgical_year: i32, setting: Option<SeriesSetting>) -> Option<CycleYear> {
        let SeriesSetting {
            liturgical_year: known,
            series,
        } = setting?;
        let series = calendar::series(liturgical_year, known, series);
        Some(CycleYear::Series(series))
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
    use crate::lectionary::Colour;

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
    fn a_day_keeps_its_own_prayer_and_borrows_what_it_lacks() {
        let office = |colour, prayer: &str| DayOffice {
            colour,
            prayer: Some(prayer.into()),
        };
        let lectionary = SeriesLectionary::new(vec![
            Sunday {
                office: office(Some(Colour::Green), "Vavaka A"),
                ..sunday("A", ["1", "2", "3"])
            },
            Sunday {
                name: "B".into(),
                same_as: Some("A".into()),
                office: office(None, "Vavaka B"),
                ..Default::default()
            },
        ]);
        let celebration = Celebration {
            date: Date::new(2027, 1, 3),
            name: "B".into(),
            liturgical_year: 2026,
        };
        let day = lectionary.readings(celebration, SeriesSetting::ANY);
        assert_eq!(day.office, office(Some(Colour::Green), "Vavaka B"));
    }

    fn texts(gospels: [Vec<Reading>; 3], series: u8) -> Vec<(String, String, bool)> {
        let mut day = sunday("Alahady manaraka ny Noely", ["A", "B", "C"]);
        for (series, gospels) in day.readings.iter_mut().zip(gospels) {
            series.gospels = gospels;
        }
        let chosen = &day.readings[usize::from(series) - 1];
        gospels_of(&day, chosen)
    }

    fn gospels_of(day: &Sunday, chosen: &Series) -> Vec<(String, String, bool)> {
        super::gospels(day, chosen)
            .into_iter()
            .map(|r| (r.kind, r.reading.reference, r.alternative))
            .collect()
    }

    fn text(kind: &str, reference: &str, alternative: bool) -> (String, String, bool) {
        (kind.into(), reference.into(), alternative)
    }

    #[test]
    fn the_gospel_is_chosen_among_the_texts_not_preached() {
        let gospels = ["Lio. 2:33-40", "Lio. 2:25-32", "Lio. 1:68-75"].map(|r| vec![reading(r)]);
        assert_eq!(
            texts(gospels, 3),
            [
                text("Filazantsara", "Lio. 2:33-40", true),
                text("Filazantsara", "Lio. 2:25-32", true),
                text("Toriteny", "Lio. 1:68-75", false),
            ]
        );
    }

    #[test]
    fn a_single_text_is_both_read_and_preached() {
        let gospels = [vec![], vec![reading("Jao. 15:1-11")], vec![]];
        assert_eq!(
            texts(gospels.clone(), 2),
            [
                text("Filazantsara", "Jao. 15:1-11", false),
                text("Toriteny", "Jao. 15:1-11", false),
            ]
        );
        assert_eq!(
            texts(gospels, 1),
            [text("Filazantsara", "Jao. 15:1-11", false)]
        );
    }

    #[test]
    fn the_book_may_name_the_gospel_itself() {
        let labelled = |reference, label: &str| Reading {
            label: Some(label.into()),
            hymns: vec![14],
            ..reading(reference)
        };
        let day = Sunday {
            readings: vec![Series {
                series: vec![1, 2, 3],
                epistle: reading("Heb. 1:1-5"),
                gospels: vec![
                    labelled("Jao. 3:16", "Filazantsara"),
                    labelled("Lio. 2:1-14", "Toriteny"),
                ],
            }],
            ..Default::default()
        };
        assert_eq!(
            gospels_of(&day, &day.readings[0]),
            [
                text("Filazantsara", "Jao. 3:16", false),
                text("Toriteny", "Lio. 2:1-14", false),
            ]
        );
        assert_eq!(
            super::gospels(&day, &day.readings[0])[0].reading.hymns,
            [14]
        );
    }

    #[test]
    fn series_with_the_same_readings_are_one() {
        let Sunday { readings, .. } = sunday("Noely", ["A", "A", "A"]);
        assert_eq!(groups(&readings), [[1, 2, 3]]);
        let Sunday { readings, .. } = sunday("Paska", ["A", "B", "A"]);
        assert_eq!(groups(&readings), [vec![1, 3], vec![2]]);
    }
}
