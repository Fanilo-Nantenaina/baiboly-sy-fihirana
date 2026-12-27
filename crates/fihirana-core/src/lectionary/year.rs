//! Le perikopa entier : tous les jours fêtés d’une année liturgique, de l’Avent à l’Avent.

use super::{DayReadings, Lectionary, SeriesSetting, upcoming};
use crate::calendar::{Date, advent, liturgical_year};
use serde::Serialize;

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct LectionaryYear {
    pub liturgical_year: i32,
    /// « Andiany III », « Taona A ».
    pub cycle: Option<String>,
}

pub fn years(
    lectionary: &dyn Lectionary,
    today: Date,
    setting: Option<SeriesSetting>,
) -> Vec<LectionaryYear> {
    let years = lectionary.years(liturgical_year(today)).into_iter();
    years
        .map(|liturgical_year| LectionaryYear {
            liturgical_year,
            cycle: lectionary.cycle(liturgical_year, setting),
        })
        .collect()
}

pub fn days(
    lectionary: &dyn Lectionary,
    liturgical_year: i32,
    setting: Option<SeriesSetting>,
) -> Vec<DayReadings> {
    let end = advent(liturgical_year + 1);
    let series = setting.unwrap_or(SeriesSetting::ANY);
    upcoming(lectionary, advent(liturgical_year), series)
        .take_while(|day| day.celebration.date < end)
        .map(|day| DayReadings {
            readings: day.known(setting.is_some()).cloned().collect(),
            ..day
        })
        .filter(|day| !day.readings.is_empty())
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::lectionary::{DatedDay, DatedLectionary, NamedReading, SeriesLectionary};

    #[test]
    fn a_series_lectionary_is_whole_after_three_years() {
        let setting = SeriesSetting {
            liturgical_year: 2026,
            series: 3,
        };
        let lectionary = SeriesLectionary::new(Vec::new());
        let years = years(&lectionary, Date::new(2026, 12, 27), Some(setting));
        let cycles: Vec<_> = years.iter().filter_map(|y| y.cycle.as_deref()).collect();
        assert_eq!(cycles, ["Andiany III", "Andiany I", "Andiany II"]);
        assert_eq!(years[0].liturgical_year, 2026);
    }

    #[test]
    fn a_dated_lectionary_shows_the_years_it_knows() {
        let day = |year, month, day, readings: usize| DatedDay {
            date: Date::new(year, month, day),
            name: "Alahady".into(),
            cause: None,
            theme: None,
            readings: vec![NamedReading::default(); readings],
        };
        let known = vec![
            day(2025, 11, 23, 1),
            day(2025, 11, 30, 1),
            day(2026, 12, 6, 0),
        ];
        let lectionary = DatedLectionary::new(known);
        let shown = years(&lectionary, Date::new(2026, 12, 27), None);
        let numbers: Vec<i32> = shown.iter().map(|y| y.liturgical_year).collect();
        assert_eq!(numbers, [2026, 2025, 2024]);
        let year = days(&lectionary, 2025, None);
        assert_eq!(year.len(), 1);
        assert_eq!(year[0].celebration.date, Date::new(2025, 11, 30));
    }
}
