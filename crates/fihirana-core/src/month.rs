//! Les jours fêtés d’un mois, d’un coup d’œil.

use crate::calendar::{Celebration, Date};
use crate::lectionary::{Lectionary, SeriesSetting, upcoming};
use serde::Serialize;

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct DayOutline {
    pub celebration: Celebration,
    pub readings: Vec<String>,
}

pub fn outline(
    lectionary: &dyn Lectionary,
    year: i32,
    month: u32,
    setting: Option<SeriesSetting>,
) -> Vec<DayOutline> {
    let first = Date::new(year, month, 1);
    upcoming(lectionary, first, setting.unwrap_or(SeriesSetting::ANY))
        .take_while(|day| (day.celebration.date.year, day.celebration.date.month) == (year, month))
        .map(|day| DayOutline {
            readings: day
                .known(setting.is_some())
                .map(|r| r.reading.reference.clone())
                .collect(),
            celebration: day.celebration,
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::lectionary::SeriesLectionary;

    #[test]
    fn names_every_day_of_the_month_and_no_other() {
        let lectionary = SeriesLectionary::new(Vec::new());
        let days: Vec<(u32, String)> = outline(&lectionary, 2026, 12, None)
            .into_iter()
            .map(|day| (day.celebration.date.day, day.celebration.name))
            .collect();
        let numbers: Vec<u32> = days.iter().map(|(day, _)| *day).collect();
        assert_eq!(numbers, [6, 13, 20, 25, 26, 27]);
        assert_eq!(days[3].1, "Andro Noely I");
    }
}
