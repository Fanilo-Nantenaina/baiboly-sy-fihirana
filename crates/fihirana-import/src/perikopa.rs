use crate::report::Report;
use serde::Serialize;

#[derive(Serialize, Default, Debug, PartialEq)]
pub struct Reading {
    pub reference: String,
    pub hymns: Vec<u32>,
}

#[derive(Serialize, Debug, PartialEq)]
pub struct Series {
    pub series: Vec<u8>,
    pub epistle: Reading,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub gospel: Option<Reading>,
}

#[derive(Serialize, Default, Debug, PartialEq)]
pub struct Sunday {
    pub name: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub old_testament: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub same_as: Option<String>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub readings: Vec<Series>,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub notes: Vec<String>,
}

fn uncertain(s: &str) -> bool {
    s.contains('?')
}

fn reading(col: &str, loc: &str, report: &mut Report) -> Option<Reading> {
    let (reference, hymns) = col.split_once(';').unwrap_or((col, ""));
    let reference = reference.trim().trim_end_matches('?').trim().to_owned();
    if reference.is_empty() {
        return None;
    }
    if uncertain(col) {
        report.review("Perikopa : à vérifier dans le livre", loc, col.trim());
    }
    let hymns = hymns
        .split_whitespace()
        .filter(|t| !uncertain(t))
        .filter_map(|t| t.parse().ok())
        .collect();
    Some(Reading { reference, hymns })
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
            sunday.old_testament = (!ot.is_empty()).then(|| ot.to_owned());
        } else if let Some(other) = line.strip_prefix('=') {
            sunday.same_as = Some(other.trim().to_owned());
        } else if let Some(note) = line.strip_prefix('>') {
            if uncertain(note) {
                report.review("Perikopa : à vérifier dans le livre", &loc, note.trim());
            }
            sunday.notes.push(note.trim().to_owned());
        } else if let Some((label, rest)) = line.split_once(' ')
            && let Some(series) = series_of(label)
        {
            let loc = format!("{loc} ({label})");
            let (epistle, gospel) = rest.split_once('|').unwrap_or((rest, ""));
            match reading(epistle, &loc, report) {
                Some(epistle) => sunday.readings.push(Series {
                    series,
                    epistle,
                    gospel: reading(gospel, &loc, report),
                }),
                None => report.review("Perikopa : ligne illisible", &loc, line),
            }
        } else {
            report.review("Perikopa : ligne illisible", &loc, line);
        }
    }
    sundays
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
        assert_eq!(
            s[0].readings[0].gospel.as_ref().unwrap().hymns,
            vec![44, 38, 39]
        );
        assert_eq!(r.review_count(), 1);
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
