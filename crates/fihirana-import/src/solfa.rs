//! Pose sur chaque parole chantée d’un culte sa partition, saisie à part.

use crate::report::Report;
use fihirana_core::liturgy::Service;
pub use fihirana_core::score::Tune;
use std::collections::BTreeMap;

/// Les partitions d’un culte, chacune à sa place : « partie/étape ».
pub type Scores = BTreeMap<String, Tune>;

/// Une parole chantée est celle dont le livre donne la tonalité ; aucune ne reste sans partition.
pub fn place(services: &mut [Service], scores: Vec<Scores>, report: &mut Report) {
    for (service, mut scores) in services.iter_mut().zip(scores) {
        for (rank, section) in service.sections.iter_mut().enumerate() {
            let location = format!("{} › {}", service.title, section.title);
            for (at, step) in section.steps.iter_mut().enumerate() {
                if step.key.is_none() {
                    continue;
                }
                let place = format!("{rank}/{at}");
                step.tune = scores.remove(&place).filter(Tune::is_whole);
                if step.tune.is_none() {
                    report.review("Litorjia : chant sans partition", &location, place);
                }
            }
        }
        for place in scores.keys() {
            report.review("Litorjia : partition sans chant", &service.title, place);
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
        (services, report.review_count())
    }

    #[test]
    fn a_sung_part_carries_its_score() {
        let (services, reviews) = placed(&[("0/1", amen(" :"))]);
        let steps = &services[0].sections[0].steps;
        assert_eq!(steps[0].tune, None);
        assert_eq!(steps[1].tune, Some(amen(" :")));
        assert_eq!(reviews, 0);
    }

    #[test]
    fn missing_broken_and_stray_scores_are_reported() {
        assert_eq!(placed(&[]).1, 1);
        assert_eq!(placed(&[("0/1", amen(" ::"))]).1, 1);
        assert_eq!(placed(&[("0/1", amen(" :")), ("0/0", amen(" :"))]).1, 1);
    }
}
