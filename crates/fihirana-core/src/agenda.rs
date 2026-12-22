use crate::calendar::Date;
use crate::lectionary::{Direction, Lectionary, Reading, SeriesSetting, SundayReadings};
use serde::{Deserialize, Serialize};

/// Une célébration à venir, prête à afficher hors de l’application.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct AgendaDay {
    pub date: String,
    pub name: String,
    pub readings: Vec<String>,
    pub hymns: Vec<String>,
}

impl AgendaDay {
    fn new(sunday: SundayReadings, series_known: bool) -> Self {
        let series_known = series_known || sunday.same_for_all();
        let Date { year, month, day } = sunday.celebration.date;
        let chosen: Vec<Reading> = sunday
            .epistle
            .into_iter()
            .chain(sunday.gospels)
            .filter(|_| series_known)
            .collect();
        let mut hymns = Vec::new();
        for reading in &chosen {
            let ranges = reading.hymn_ranges.iter().map(|[a, b]| format!("{a}-{b}"));
            for hymn in reading.hymns.iter().map(u32::to_string).chain(ranges) {
                if !hymns.contains(&hymn) {
                    hymns.push(hymn);
                }
            }
        }
        Self {
            date: format!("{year:04}-{month:02}-{day:02}"),
            name: sunday.celebration.name,
            readings: sunday
                .old_testament
                .into_iter()
                .chain(chosen.into_iter().map(|r| r.reference))
                .collect(),
            hymns,
        }
    }
}

/// Les `count` prochaines célébrations ; sans série choisie, seulement ce qui n’en dépend pas.
pub fn upcoming(
    lectionary: &Lectionary,
    from: Date,
    count: usize,
    setting: Option<SeriesSetting>,
) -> Vec<AgendaDay> {
    let known = setting.is_some();
    let setting = setting.unwrap_or(SeriesSetting {
        liturgical_year: 0,
        series: 1,
    });
    let mut from = from;
    (0..count)
        .map(|_| {
            let sunday = lectionary.nearest(from, Direction::Forward, setting);
            from = sunday.celebration.date.plus(1);
            AgendaDay::new(sunday, known)
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::calendar;
    use crate::lectionary::{Series, Sunday};

    fn today() -> Date {
        Date::new(2026, 12, 22)
    }

    fn lectionary(series: &[u8]) -> Lectionary {
        let reading = |reference: &str, hymns: &[u32]| Reading {
            reference: reference.into(),
            hymns: hymns.into(),
            hymn_ranges: vec![[10, 12]],
            ..Default::default()
        };
        Lectionary::new(vec![Sunday {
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
