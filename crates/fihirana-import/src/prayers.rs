//! Livre de prières d’une Église, écrit comme sa liturgie : « == identifiant | titre | précision ».

use crate::litorjia;
use crate::liturgy_sources::Library;
use crate::report::Report;
use fihirana_core::liturgy::{Section, Service};
use fihirana_core::prayers::{Prayer, PrayerGroup};

fn prayer(Section { title, steps, .. }: Section) -> Option<Prayer> {
    let mut parts = title.split('|').map(str::trim);
    Some(Prayer {
        id: parts.next()?.to_owned(),
        title: parts.next()?.to_owned(),
        subtitle: parts.next().map(str::to_owned),
        steps,
    })
}

fn group(Service { title, sections }: Service, report: &mut Report) -> PrayerGroup {
    let mut prayers = Vec::new();
    for section in sections {
        let heading = section.title.clone();
        match prayer(section) {
            Some(prayer) => prayers.push(prayer),
            None => report.review("Vavaka : titre illisible", &title, heading),
        }
    }
    PrayerGroup { title, prayers }
}

pub fn parse(text: &str, library: &Library, report: &mut Report) -> Vec<PrayerGroup> {
    let mut services = litorjia::parse(text, report);
    library.complete(&mut services, report);
    services
        .into_iter()
        .map(|service| group(service, report))
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use fihirana_core::liturgy::Voice;
    use fihirana_core::reference::BookIndex;

    #[test]
    fn a_title_names_the_prayer_and_its_detail() {
        let library = Library {
            books: &[],
            index: &BookIndex::new(&[]),
            hymnal: None,
        };
        let text = "=== Fanekena\n== batisa | Fanekena batisa\n! Fanontaniana.\n\
                    V: Ekenareo ve ? / Eny.\n\n=== Vavaka\n== rainay | Rainay | Mat. 6:9-13\nV: Rainay\n== hafa\n";
        let mut report = Report::default();
        let groups = parse(text, &library, &mut report);
        let titles: Vec<(&str, &str, Option<&str>)> = groups
            .iter()
            .flat_map(|g| &g.prayers)
            .map(|p| (p.id.as_str(), p.title.as_str(), p.subtitle.as_deref()))
            .collect();
        assert_eq!(
            titles,
            [
                ("batisa", "Fanekena batisa", None),
                ("rainay", "Rainay", Some("Mat. 6:9-13")),
            ]
        );
        let steps = &groups[0].prayers[0].steps;
        assert_eq!(steps[0].voice, Voice::Rubric);
        assert_eq!(steps[1].lines, ["Ekenareo ve\u{202f}?", "Eny."]);
        assert_eq!(report.review_count(), 1);
    }
}
