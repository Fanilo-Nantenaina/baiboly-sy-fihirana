//! Périkopa publié jour par jour, sans cycle.

use super::{DayReadings, Direction, Lectionary, NamedReading, SeriesSetting};
use crate::calendar::{Celebration, Date, liturgical_year};
use serde::{Deserialize, Serialize};
use std::collections::{BTreeMap, BTreeSet};

const UNNAMED: &str = "Alahady";
const UNPUBLISHED: &str = "Tsy mbola ao anatin’ny app ny perikopa amin’ity daty ity.";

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

/// Un jour publié de nouveau remplace celui que l’on avait.
pub fn merged(known: Vec<DatedDay>, published: Vec<DatedDay>) -> Vec<DatedDay> {
    let mut days: BTreeMap<Date, DatedDay> = BTreeMap::new();
    for day in known.into_iter().chain(published) {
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
            series: 1,
            readings: day.map(|day| day.readings.clone()).unwrap_or_default(),
            notes: match day {
                Some(day) => day.cause.clone().into_iter().collect(),
                None => vec![UNPUBLISHED.into()],
            },
            groups: Vec::new(),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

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
        assert_eq!(after.notes, [UNPUBLISHED]);
    }
}
