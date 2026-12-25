use crate::report::Report;
use fihirana_core::calendar::{self, Date};
pub use fihirana_core::lectionary::{Reading, Series, Sunday};
use fihirana_core::reference::BOOK_NUMBERS;
use std::collections::BTreeMap;

/// Assez pour voir toutes les places possibles de Pâques et de Noël dans la semaine.
const CHECKED_DAYS: i64 = 366 * 60;

/// « 1 Kor. 12.2-11 » s’écrit « I Kor. 12.2-11 » dans le livre.
fn with_roman_books(references: &str) -> String {
    let roman = |part: &str| {
        BOOK_NUMBERS.iter().enumerate().find_map(|(i, number)| {
            let rest = part.strip_prefix(&format!("{} ", i + 1))?;
            Some(format!("{number} {rest}"))
        })
    };
    references
        .split(" ; ")
        .map(|part| roman(part).unwrap_or_else(|| part.to_owned()))
        .collect::<Vec<_>>()
        .join(" ; ")
}

fn uncertain(s: &str) -> bool {
    s.contains('?')
}

fn reading(col: &str, loc: &str, report: &mut Report) -> Option<Reading> {
    let (reference, hymns) = col.split_once(';').unwrap_or((col, ""));
    let reference = with_roman_books(reference.trim().trim_end_matches('?').trim());
    if reference.is_empty() {
        return None;
    }
    if uncertain(col) {
        report.review("Perikopa : à vérifier dans le livre", loc, col.trim());
    }
    let mut out = Reading {
        reference,
        ..Default::default()
    };
    for token in hymns.split_whitespace().filter(|t| !uncertain(t)) {
        let token = token.trim_end_matches([',', ';', '.']);
        if let Some(label) = token.strip_prefix('(').and_then(|t| t.strip_suffix(')')) {
            out.label = Some(label.to_owned());
        } else if let Some((a, b)) = token.split_once(['-', '–'])
            && let (Ok(a), Ok(b)) = (a.parse(), b.parse())
        {
            out.hymn_ranges.push([a, b]);
        } else if let Ok(n) = token.parse() {
            out.hymns.push(n);
        }
    }
    Some(out)
}

fn series_of(label: &str) -> Option<Vec<u8>> {
    match label {
        "I." => Some(vec![1]),
        "II." => Some(vec![2]),
        "III." => Some(vec![3]),
        "I-III." => Some(vec![1, 2, 3]),
        _ => None,
    }
}

pub fn parse(text: &str, report: &mut Report) -> Vec<Sunday> {
    let mut sundays: Vec<Sunday> = Vec::new();
    for line in text
        .lines()
        .map(str::trim)
        .filter(|l| !l.is_empty() && !l.starts_with('#'))
    {
        if let Some(name) = line.strip_prefix("==") {
            let name = name.trim();
            if uncertain(name) {
                report.review(
                    "Perikopa : à vérifier dans le livre",
                    name,
                    "nom du dimanche",
                );
            }
            sundays.push(Sunday {
                name: name.trim_end_matches('?').trim().to_owned(),
                ..Default::default()
            });
            continue;
        }
        let Some(sunday) = sundays.last_mut() else {
            continue;
        };
        let loc = sunday.name.clone();
        if let Some(ot) = line.strip_prefix("T.T.") {
            if uncertain(ot) {
                report.review(
                    "Perikopa : à vérifier dans le livre",
                    &loc,
                    format!("T.T. {}", ot.trim()),
                );
            }
            let ot = ot.trim().trim_end_matches('?').trim();
            sunday.old_testament = (!ot.is_empty()).then(|| with_roman_books(ot));
        } else if let Some(other) = line.strip_prefix('=') {
            sunday.same_as = Some(other.trim().to_owned());
        } else if let Some(note) = line.strip_prefix('>') {
            if uncertain(note) {
                report.review("Perikopa : à vérifier dans le livre", &loc, note.trim());
            }
            sunday.notes.push(note.trim().to_owned());
        } else if let Some(more) = line.strip_prefix('|') {
            let loc = format!("{loc} (suite)");
            match (sunday.readings.last_mut(), reading(more, &loc, report)) {
                (Some(series), Some(r)) => series.gospels.push(r),
                _ => report.review("Perikopa : ligne illisible", &loc, line),
            }
        } else if let Some((label, rest)) = line.split_once(' ')
            && let Some(series) = series_of(label)
        {
            let loc = format!("{loc} ({label})");
            let (epistle, gospel) = rest.split_once('|').unwrap_or((rest, ""));
            match reading(epistle, &loc, report) {
                Some(epistle) => sunday.readings.push(Series {
                    series,
                    epistle,
                    gospels: reading(gospel, &loc, report).into_iter().collect(),
                }),
                None => report.review("Perikopa : ligne illisible", &loc, line),
            }
        } else {
            report.review("Perikopa : ligne illisible", &loc, line);
        }
    }
    sundays
}

/// Signale les fêtes du calendrier que le périkopa ne contient pas.
pub fn check_calendar(sundays: &[Sunday], from: Date, report: &mut Report) {
    let missing: BTreeMap<String, Date> = (0..CHECKED_DAYS)
        .rev()
        .filter_map(|days| calendar::celebration(from.plus(days)))
        .filter(|day| !sundays.iter().any(|sunday| sunday.name == day.name))
        .map(|day| (day.name, day.date))
        .collect();
    for (name, Date { year, month, day }) in missing {
        let detail = format!("à partir du {day:02}/{month:02}/{year}");
        report.review("Perikopa : fête du calendrier sans lectures", name, detail);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn parses_sunday() {
        let mut r = Report::default();
        let s = parse(
            "== Alahady I amin’ny Advento\nT.T. Jer. 33.14-18\nI.   Rom. 13.11-14 ; 378 42 50 37 | Mat. 21.1-9 ; 44 38 39 17?\n",
            &mut r,
        );
        assert_eq!(s[0].old_testament.as_deref(), Some("Jer. 33.14-18"));
        assert_eq!(s[0].readings[0].epistle.hymns, vec![378, 42, 50, 37]);
        assert_eq!(s[0].readings[0].gospels[0].hymns, vec![44, 38, 39]);
        assert_eq!(r.review_count(), 1);
    }

    #[test]
    fn second_gospel_with_label_and_range() {
        let mut r = Report::default();
        let s = parse(
            "== Andro Noely I\nI-III. Heb. 1.1-5 ; 3 231 | Jao. 3.16 ; hira 53-82 (Filazantsara), 173\n | Lio. 2.1-14 ; 701 14 (Toriteny) 67\n",
            &mut r,
        );
        let g = &s[0].readings[0].gospels;
        assert_eq!(g[0].label.as_deref(), Some("Filazantsara"));
        assert_eq!(g[0].hymn_ranges, vec![[53, 82]]);
        assert_eq!(g[0].hymns, vec![173]);
        assert_eq!(g[1].label.as_deref(), Some("Toriteny"));
        assert_eq!(g[1].hymns, vec![701, 14, 67]);
        assert_eq!(r.review_count(), 0);
    }

    #[test]
    fn a_feast_without_readings_is_reported() {
        let named = |name: String| Sunday {
            name,
            ..Default::default()
        };
        let from = Date::new(2026, 11, 29);
        let mut all: Vec<Sunday> = (0..CHECKED_DAYS)
            .filter_map(|days| calendar::celebration(from.plus(days)))
            .map(|day| named(day.name))
            .collect();
        let mut complete = Report::default();
        check_calendar(&all, from, &mut complete);
        assert_eq!(complete.review_count(), 0);
        all.retain(|sunday| sunday.name != "Alahadin’ny Epifania");
        let mut report = Report::default();
        check_calendar(&all, from, &mut report);
        assert_eq!(report.review_count(), 1);
        assert!(report.to_markdown("").contains("à partir du 03/01/2027"));
    }

    #[test]
    fn same_as_and_all_series() {
        let mut r = Report::default();
        let s = parse(
            "== A\nI-III. 2 Pet. 1.12-18 ; 433 | Mat. 17.1-9 ; 667\n== B\n= A\n",
            &mut r,
        );
        assert_eq!(s[0].readings[0].series, vec![1, 2, 3]);
        assert_eq!(s[1].same_as.as_deref(), Some("A"));
        assert_eq!(r.review_count(), 0);
    }
}
