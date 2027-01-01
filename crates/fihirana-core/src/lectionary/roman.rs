//! Lectures de la messe, en trois années A, B et C.

use super::{
    CycleYear, DayOffice, DayReadings, Direction, Lectionary, NamedReading, SeriesSetting,
};
use crate::calendar::{Date, roman};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct RomanDay {
    pub name: String,
    /// Années A, B, C.
    pub years: [Vec<NamedReading>; 3],
}

pub struct RomanLectionary {
    days: Vec<RomanDay>,
}

impl RomanLectionary {
    pub fn new(days: Vec<RomanDay>) -> Self {
        Self { days }
    }
}

fn letter(year: usize) -> Option<CycleYear> {
    Some(CycleYear::Letter(roman::YEARS[year]))
}

impl Lectionary for RomanLectionary {
    fn cycle(&self, liturgical_year: i32, _: Option<SeriesSetting>) -> Option<CycleYear> {
        letter(roman::year(liturgical_year))
    }

    fn nearest(&self, from: Date, direction: Direction, _: SeriesSetting) -> DayReadings {
        let celebration = direction
            .week(from)
            .find_map(roman::celebration)
            .expect("un dimanche par semaine");
        let year = roman::year(celebration.liturgical_year);
        let day = self.days.iter().find(|day| day.name == celebration.name);
        DayReadings {
            theme: None,
            office: DayOffice::default(),
            cycle: letter(year),
            series: 1,
            readings: day.map(|day| day.years[year].clone()).unwrap_or_default(),
            notes: Vec::new(),
            groups: Vec::new(),
            celebration,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::lectionary::Reading;

    #[test]
    fn follows_the_three_years() {
        let read = |reference: &str| {
            vec![NamedReading {
                reading: Reading {
                    reference: reference.into(),
                    ..Default::default()
                },
                ..Default::default()
            }]
        };
        let lectionary = RomanLectionary::new(vec![
            RomanDay {
                name: "Noely, Fahaterahan’ny Tompo".into(),
                years: ["a", "Jaona 1:1-18", "c"].map(read),
            },
            RomanDay {
                name: "Alahady I amin’ny Fiaviana".into(),
                years: ["a", "b", "c"].map(read),
            },
        ]);
        let first = |y, m, d| {
            let setting = SeriesSetting {
                liturgical_year: 0,
                series: 1,
            };
            let day = lectionary.nearest(Date::new(y, m, d), Direction::Forward, setting);
            (
                day.cycle.unwrap(),
                day.readings[0].reading.reference.clone(),
            )
        };
        assert_eq!(first(2026, 11, 24), (CycleYear::Letter('B'), "b".into()));
        assert_eq!(
            first(2026, 12, 25),
            (CycleYear::Letter('B'), "Jaona 1:1-18".into())
        );
    }
}
