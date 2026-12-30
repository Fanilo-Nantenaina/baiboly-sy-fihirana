//! Pose sur chaque parole chantée d’un culte sa partition, saisie à part ; leurs premières lettres
//! doivent s’accorder.

use crate::report::Report;
use fihirana_core::liturgy::{Service, Step};
pub use fihirana_core::score::Tune;
use fihirana_core::text::fold;
use std::collections::BTreeMap;

/// Les partitions d’un culte, chacune à sa place : « partie/étape ».
pub type Scores = BTreeMap<String, Tune>;

const COMPARED: usize = 12;
const WORDS: char = 'w';

fn letters<'a>(texts: impl Iterator<Item = &'a String>) -> String {
    let texts = texts.map(|text| fold(text));
    texts
        .flat_map(|text| {
            text.chars()
                .filter(|c| c.is_alphabetic())
                .collect::<Vec<_>>()
        })
        .collect()
}

fn sings(tune: &Tune, step: &Step) -> bool {
    let sung = tune.groups.iter().flat_map(|group| {
        let row = group.rows.chars().position(|row| row == WORDS);
        let bars = group.bars.iter();
        bars.flat_map(move |bar| row.and_then(|row| bar.lines.get(row)).into_iter().flatten())
    });
    let opening: String = letters(sung).chars().take(COMPARED).collect();
    letters(step.lines.iter()).starts_with(&opening)
}

/// Une parole chantée est celle dont le livre donne la tonalité ; aucune ne reste sans partition.
pub fn place(services: &mut [Service], scores: Vec<Scores>, report: &mut Report) {
    if services.len() != scores.len() {
        let detail = format!("{} pour {} cultes", scores.len(), services.len());
        report.fault("Litorjia : cultes sans partitions", "", detail);
    }
    for (service, mut scores) in services.iter_mut().zip(scores) {
        for (rank, section) in service.sections.iter_mut().enumerate() {
            let location = format!("{} › {}", service.title, section.title);
            for (at, step) in section.steps.iter_mut().enumerate() {
                if step.key.is_none() {
                    continue;
                }
                let place = format!("{rank}/{at}");
                let tune = scores.remove(&place).filter(Tune::is_whole);
                match &tune {
                    None => report.fault("Litorjia : chant sans partition", &location, place),
                    Some(tune) if !sings(tune, step) => {
                        report.fault("Litorjia : partition d’une autre parole", &location, place);
                    }
                    Some(_) => {}
                }
                step.tune = tune;
            }
        }
        for place in scores.keys() {
            report.fault("Litorjia : partition sans chant", &service.title, place);
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::litorjia::parse;
    use fihirana_core::score::{Bar, Group};

    fn amen(beats: &str) -> Tune {
        let line = |notes: [&str; 2]| notes.map(str::to_owned).to_vec();
        Tune {
            key: "C".into(),
            time: "2/4".into(),
            groups: vec![Group {
                rows: "Sw".into(),
                bars: vec![Bar {
                    beats: beats.into(),
                    lines: vec![line(["r", "d"]), line(["A-", "mena."])],
                    ..Default::default()
                }],
                cue: None,
            }],
            ..Default::default()
        }
    }

    fn placed(scores: &[(&str, Tune)]) -> (Vec<Service>, usize) {
        let mut report = Report::default();
        let text = "=== FANAO\n== TENY\nP: Mivavaka isika.\n♪ Dô dia C 2/4\nF♪: Amena.\n";
        let mut services = parse(text, &mut report);
        let scores = scores
            .iter()
            .map(|(place, tune)| ((*place).to_owned(), tune.clone()))
            .collect();
        place(&mut services, vec![scores], &mut report);
        (services, report.fault_count())
    }

    #[test]
    fn a_sung_part_carries_its_score() {
        let (services, faults) = placed(&[("0/1", amen(" :"))]);
        let steps = &services[0].sections[0].steps;
        assert_eq!(steps[0].tune, None);
        assert_eq!(steps[1].tune, Some(amen(" :")));
        assert_eq!(faults, 0);
    }

    #[test]
    fn missing_broken_and_stray_scores_are_reported() {
        assert_eq!(placed(&[]).1, 1);
        assert_eq!(placed(&[("0/1", amen(" ::"))]).1, 1);
        assert_eq!(placed(&[("0/1", amen(" :")), ("0/0", amen(" :"))]).1, 1);
        let mut other = amen(" :");
        other.groups[0].bars[0].lines[1] = vec!["Ho-".into(), "sana".into()];
        assert_eq!(placed(&[("0/1", other)]).1, 1);
    }
}
