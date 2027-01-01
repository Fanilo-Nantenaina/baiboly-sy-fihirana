//! Périkopa publié jour par jour, sans cycle.

use super::{DayOffice, DayReadings, Direction, Lectionary, NamedReading, SeriesSetting};
use crate::calendar::{Celebration, Date, liturgical_year};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

const UNNAMED: &str = "Alahady";

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct DatedDay {
    pub date: Date,
    pub name: String,
    /// Ce que l’Église fête ce jour-là en plus : une branche, une œuvre.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub cause: Option<String>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub theme: Option<String>,
    pub readings: Vec<NamedReading>,
}

impl DatedDay {
    /// Le même jour publié de nouveau, sans perdre ce qu’il ne redit pas.
    fn renewed(self, published: Self) -> Self {
        let shorter = published.readings.len() < self.readings.len();
        Self {
            cause: published.cause.or(self.cause),
            theme: published.theme.or(self.theme),
            readings: if shorter {
                self.readings
            } else {
                published.readings
            },
            ..published
        }
    }
}

/// Un jour publié de nouveau remplace celui que l’on avait.
pub fn merged(known: Vec<DatedDay>, published: Vec<DatedDay>) -> Vec<DatedDay> {
    let mut days: BTreeMap<Date, DatedDay> = BTreeMap::new();
    for day in known.into_iter().chain(published) {
        let day = match days.remove(&day.date) {
            Some(before) => before.renewed(day),
            None => day,
        };
        days.insert(day.date, day);
    }
    days.into_values().collect()
}

pub struct DatedLectionary {
    days: Vec<DatedDay>,
}

impl DatedLectionary {
    pub fn new(days: Vec<DatedDay>) -> Self {
        Self { days }
    }
}

fn on(date: Date, name: &str) -> Celebration {
    Celebration {
        date,
        name: name.into(),
        liturgical_year: liturgical_year(date),
    }
}

impl Lectionary for DatedLectionary {
    fn until(&self) -> Option<Date> {
        self.days.iter().map(|day| day.date).max()
    }

    fn years(&self, _: i32) -> Vec<i32> {
        let years = self.days.iter().map(|day| liturgical_year(day.date));
        let years: BTreeSet<i32> = years.collect();
        years.into_iter().rev().collect()
    }

    fn nearest(&self, from: Date, direction: Direction, _: SeriesSetting) -> DayReadings {
        let mut week = direction.week(from);
        let found = week.clone().find_map(|date| {
            let known = self.days.iter().find(|day| day.date == date);
            (known.is_some() || date.weekday() == 0).then_some((date, known))
        });
        let (date, day) = found.unwrap_or_else(|| (week.next().unwrap_or(from), None));
        DayReadings {
            celebration: on(date, day.map_or(UNNAMED, |day| &day.name)),
            theme: day.and_then(|day| day.theme.clone()),
            office: DayOffice::default(),
            cycle: None,
            series: 1,
            readings: day.map(|day| day.readings.clone()).unwrap_or_default(),
            notes: day.and_then(|day| day.cause.clone()).into_iter().collect(),
            groups: Vec::new(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::lectionary::Reading;

    #[test]
    fn a_day_published_again_never_loses_a_reading() {
        let day = |references: &[&str], theme: Option<&str>| DatedDay {
            date: Date::new(2026, 12, 13),
            name: "Alahady III amin’ny Advento".into(),
            cause: None,
            theme: theme.map(Into::into),
            readings: references
                .iter()
                .map(|reference| NamedReading {
                    reading: Reading {
                        reference: (*reference).into(),
                        ..Default::default()
                    },
                    ..Default::default()
                })
                .collect(),
        };
        let known = day(&["Mal. 3:19-24", "Lio. 13:22-30"], Some("Fiadanana"));
        let partial = merged(vec![known.clone()], vec![day(&["Lio. 13:22-30"], None)]);
        assert_eq!(partial, std::slice::from_ref(&known));
        let corrected = day(&["Mal. 3:19-24", "Lio. 13:22-31"], Some("Fiadanana"));
        assert_eq!(merged(vec![known], vec![corrected.clone()]), [corrected]);
    }

    #[test]
    fn follows_the_published_days_then_says_when_they_end() {
        let day = |d: u32, name: &str| DatedDay {
            date: Date::new(2026, 12, d),
            name: name.into(),
            cause: None,
            theme: None,
            readings: vec![NamedReading::default()],
        };
        let lectionary = DatedLectionary::new(vec![day(27, "Noely"), day(22, "Talata")]);
        let next = |from| lectionary.nearest(from, Direction::Forward, SeriesSetting::ANY);
        assert_eq!(next(Date::new(2026, 12, 21)).celebration.name, "Talata");
        assert_eq!(next(Date::new(2026, 12, 23)).celebration.name, "Noely");
        let after = next(Date::new(2026, 12, 28));
        assert_eq!(after.celebration.date, Date::new(2027, 1, 3));
        assert!(after.readings.is_empty());
        assert!(after.notes.is_empty());
    }
}
