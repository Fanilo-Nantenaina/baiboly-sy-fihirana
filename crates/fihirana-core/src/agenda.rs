use crate::calendar::{Celebration, Date};
use crate::lectionary::{self, DayReadings, Lectionary, SeriesSetting};
use crate::quote::Quote;
use serde::{Deserialize, Serialize};

fn written(date: Date) -> String {
    format!("{:04}-{:02}-{:02}", date.year, date.month, date.day)
}

/// Une célébration à venir, prête à afficher hors de l’application.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct AgendaDay {
    pub date: String,
    pub name: String,
    pub readings: Vec<String>,
    pub hymns: Vec<String>,
}

impl AgendaDay {
    fn new(day: DayReadings, series_known: bool) -> Self {
        let mut hymns = Vec::new();
        for reading in day.known(series_known).map(|r| &r.reading) {
            let ranges = reading.hymn_ranges.iter().map(|[a, b]| format!("{a}-{b}"));
            for hymn in reading.hymns.iter().map(u32::to_string).chain(ranges) {
                if !hymns.contains(&hymn) {
                    hymns.push(hymn);
                }
            }
        }
        let lines = day.references(series_known).into_iter();
        let readings = lines.map(|texts| texts.join(" na ")).collect();
        let Celebration { date, name, .. } = day.celebration;
        Self {
            date: written(date),
            name,
            readings,
            hymns,
        }
    }
}

/// Les `count` prochaines célébrations ; sans série choisie, seulement ce qui n’en dépend pas.
pub fn upcoming(
    lectionary: &dyn Lectionary,
    from: Date,
    count: usize,
    setting: Option<SeriesSetting>,
) -> Vec<AgendaDay> {
    let known = setting.is_some();
    lectionary::upcoming(lectionary, from, setting.unwrap_or(SeriesSetting::ANY))
        .take(count)
        .map(|day| AgendaDay::new(day, known))
        .collect()
}

/// Verset du jour, prêt à afficher hors de l’application.
#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct AgendaVerse {
    pub date: String,
    pub label: String,
    pub text: String,
}

impl AgendaVerse {
    pub fn new(date: Date, quote: &Quote) -> Self {
        Self {
            date: written(date),
            label: quote.entry.label.clone(),
            text: quote.lines.join(" "),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::calendar;
    use crate::lectionary::{Reading, Series, SeriesLectionary, Sunday};

    fn today() -> Date {
        Date::new(2026, 12, 22)
    }

    fn lectionary(series: &[u8]) -> SeriesLectionary {
        let reading = |reference: &str, hymns: &[u32]| Reading {
            reference: reference.into(),
            hymns: hymns.into(),
            hymn_ranges: vec![[10, 12]],
            ..Default::default()
        };
        SeriesLectionary::new(vec![Sunday {
            name: calendar::next(today()).name,
            old_testament: Some("Isa. 9.1-6".into()),
            readings: vec![Series {
                series: series.into(),
                epistle: reading("Tit. 2.11-14", &[42, 7]),
                gospels: vec![reading("Lio. 2.1-14", &[7, 45])],
            }],
            ..Default::default()
        }])
    }

    #[test]
    fn lists_successive_celebrations() {
        let setting = SeriesSetting {
            liturgical_year: 2027,
            series: 1,
        };
        let days = upcoming(&lectionary(&[1, 2, 3]), today(), 60, Some(setting));
        assert_eq!(days.len(), 60);
        assert!(days.windows(2).all(|pair| pair[0].date < pair[1].date));
        assert!(days[0].date.as_str() >= "2026-12-22");
        assert_eq!(
            days[0].readings,
            ["Isa. 9.1-6", "Tit. 2.11-14", "Lio. 2.1-14"]
        );
        assert_eq!(days[0].hymns, ["42", "7", "10-12", "45"]);
    }

    #[test]
    fn hides_what_depends_on_an_unknown_series() {
        let days = upcoming(&lectionary(&[1]), today(), 1, None);
        assert_eq!(days[0].readings, ["Isa. 9.1-6"]);
        assert!(days[0].hymns.is_empty());
        let shared = upcoming(&lectionary(&[1, 2, 3]), today(), 1, None);
        assert_eq!(shared[0].readings.len(), 3);
    }
}
