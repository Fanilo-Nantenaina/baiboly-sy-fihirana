//! Lectures de la messe : « A. I | tononkira | II | evanjely », la lecture II pouvant manquer.

use crate::report::Report;
use fihirana_core::lectionary::{NamedReading, Reading, RomanDay};
use fihirana_sources::references::{Numbering, Reader};

const YEARS: [&str; 3] = ["A.", "B.", "C."];
const UNREADABLE: &str = "Perikopa katolika : ligne illisible";
const KINDS: [&str; 4] = ["Vakiteny I", "Tononkira", "Vakiteny II", "Evanjely"];

fn readings(columns: &str, day: &str, reader: &Reader, report: &mut Report) -> Vec<NamedReading> {
    let columns: Vec<&str> = columns.split('|').map(str::trim).collect();
    if ![KINDS.len() - 1, KINDS.len()].contains(&columns.len()) {
        report.fault(UNREADABLE, day, columns.join(" | "));
    }
    let kinds = KINDS
        .iter()
        .filter(|kind| columns.len() == KINDS.len() || **kind != "Vakiteny II");
    kinds
        .zip(&columns)
        .filter_map(|(kind, column)| {
            let Some(tidy) = reader.tidy(column, Numbering::Hebrew) else {
                report.fault("Perikopa katolika : référence illisible", day, *column);
                return None;
            };
            Some(NamedReading {
                kind: (*kind).into(),
                reading: Reading {
                    reference: tidy.reference,
                    ..Default::default()
                },
                absent: tidy.absent,
                ..Default::default()
            })
        })
        .collect()
}

pub fn parse(text: &str, reader: &Reader, report: &mut Report) -> Vec<RomanDay> {
    let mut days: Vec<RomanDay> = Vec::new();
    let lines = text.lines().map(str::trim);
    for line in lines.filter(|line| !line.is_empty() && !line.starts_with('#')) {
        if let Some(name) = line.strip_prefix("==") {
            days.push(RomanDay {
                name: name.trim().into(),
                ..Default::default()
            });
        } else if let Some(day) = days.last_mut()
            && let Some((label, columns)) = line.split_once(' ')
            && let Some(year) = YEARS.iter().position(|year| *year == label)
        {
            day.years[year] = readings(columns, &day.name, reader, report);
        } else {
            let day = days.last().map_or("", |day| &day.name);
            report.fault(UNREADABLE, day, line);
        }
    }
    days
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_line_that_is_not_a_year_is_a_fault() {
        let mut report = Report::default();
        let text = "# Vakiteny\n\nA. x\n== Epifania\nD. Iz. 60:1-6\nA. a | b\n";
        let days = parse(text, &Reader::new(&[]), &mut report);
        assert_eq!(days.len(), 1);
        assert_eq!(report.fault_count(), 5);
    }
}
