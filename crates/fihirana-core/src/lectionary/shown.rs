//! Un jour tel que l’interface le montre.

use super::{CycleYear, DayReadings, NamedReading};
use crate::calendar::Celebration;
use serde::Serialize;

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct ShownReading {
    #[serde(flatten)]
    pub reading: NamedReading,
    /// Au choix avec celle qui la précède.
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub joined: bool,
}

/// Les lectures sûres, et les lignes qui les résument.
#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct ShownDay {
    pub celebration: Celebration,
    pub theme: Option<String>,
    pub cycle: Option<CycleYear>,
    pub series: u8,
    pub notes: Vec<String>,
    pub groups: Vec<Vec<u8>>,
    pub readings: Vec<ShownReading>,
    pub references: Vec<Vec<String>>,
}

impl ShownDay {
    pub fn new(day: DayReadings, series_known: bool) -> Self {
        let references = day.references(series_known);
        let mut readings: Vec<ShownReading> = Vec::new();
        for reading in day.known(series_known) {
            let before = readings.last();
            readings.push(ShownReading {
                joined: before.is_some_and(|before| reading.joins(&before.reading)),
                reading: reading.clone(),
            });
        }
        Self {
            celebration: day.celebration,
            theme: day.theme,
            cycle: day.cycle,
            series: day.series,
            notes: day.notes,
            groups: day.groups,
            readings,
            references,
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::calendar::Date;
    use crate::lectionary::Reading;

    fn reading(kind: &str, reference: &str, alternative: bool, in_series: bool) -> NamedReading {
        NamedReading {
            kind: kind.into(),
            reading: Reading {
                reference: reference.into(),
                ..Default::default()
            },
            alternative,
            in_series,
            ..Default::default()
        }
    }

    fn day(readings: Vec<NamedReading>) -> DayReadings {
        DayReadings {
            celebration: Celebration {
                date: Date::new(2026, 12, 27),
                name: "Alahady".into(),
                liturgical_year: 2026,
            },
            theme: None,
            cycle: None,
            series: 1,
            readings,
            notes: Vec::new(),
            groups: vec![vec![1], vec![2, 3]],
        }
    }

    #[test]
    fn texts_to_choose_from_stay_together() {
        let shown = ShownDay::new(
            day(vec![
                reading("Testamenta Taloha", "Isa. 1:1", false, false),
                reading("Filazantsara", "Lio. 1:1", true, true),
                reading("Filazantsara", "Lio. 2:1", true, true),
                reading("Toriteny", "Lio. 3:1", true, true),
                reading("Epistily", "Isa. 1:1", false, true),
            ]),
            true,
        );
        let joined: Vec<bool> = shown.readings.iter().map(|r| r.joined).collect();
        assert_eq!(joined, [false, false, true, false, false]);
        assert_eq!(
            shown.references,
            [
                vec!["Isa. 1:1"],
                vec!["Lio. 1:1", "Lio. 2:1"],
                vec!["Lio. 3:1"]
            ]
        );
    }

    #[test]
    fn without_a_series_only_the_common_readings_are_shown() {
        let shown = ShownDay::new(
            day(vec![
                reading("Testamenta Taloha", "Isa. 1:1", false, false),
                reading("Epistily", "Rom. 1:1", false, true),
            ]),
            false,
        );
        assert_eq!(shown.references, [["Isa. 1:1"]]);
        assert_eq!(shown.readings.len(), 1);
    }
}
