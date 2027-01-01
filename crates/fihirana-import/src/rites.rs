//! Les cérémonies d’une Église, saisies dans un seul livre : « ==== groupe », puis « === identifiant | titre »
//! et le texte, écrit comme celui de la liturgie.

use crate::churches::FLM;
use crate::report::Report;
use crate::{hymn_places, litorjia};
use fihirana_core::liturgy::Service;
use fihirana_core::profile::Rite;
use std::collections::HashSet;

/// Églises dont le livre est saisi : `ritoaly-flm.txt`.
const BOOKS: [&str; 1] = [FLM];

pub fn book_of(church: &str) -> Option<String> {
    BOOKS
        .contains(&church)
        .then(|| format!("ritoaly-{church}.txt"))
}

/// Chaque groupe et son texte, dans l’ordre du livre.
fn groups(text: &str) -> Vec<(&str, String)> {
    let mut groups: Vec<(&str, String)> = Vec::new();
    for line in text.lines() {
        if let Some(title) = line.strip_prefix("====") {
            groups.push((title.trim(), String::new()));
        } else if let Some((_, body)) = groups.last_mut() {
            body.push_str(line);
            body.push('\n');
        }
    }
    groups
}

fn rite(church: &str, group: &str, service: &mut Service) -> Option<Rite> {
    let (id, title) = service.title.split_once('|')?;
    let (id, title) = (id.trim().to_owned(), title.trim().to_owned());
    service.title.clone_from(&title);
    Some(Rite {
        document: format!("{id}/{church}"),
        id,
        title,
        group: Some(group.to_owned()),
    })
}

pub fn parse(church: &str, text: &str, report: &mut Report) -> Vec<(Rite, Service)> {
    let mut rites = Vec::new();
    let mut known = HashSet::new();
    for (group, body) in groups(text) {
        for mut service in litorjia::parse(&body, report) {
            hymn_places::assign_rite(group, &mut service, report);
            match rite(church, group, &mut service) {
                Some(rite) if known.insert(rite.id.clone()) => rites.push((rite, service)),
                _ => report.fault("Ritoaly : titre illisible ou répété", group, &service.title),
            }
        }
    }
    rites
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_book_keeps_each_ceremony_under_its_title() {
        let mut report = Report::default();
        let text = "# Boky\n==== Batisa\n=== zaza | Batisan-jaza\nP: Ry havana\n== Hira\n@ hira\n\
                    ==== Fanambadiana\n=== mariazy | Tsodrano\nP: Ry havana\n=== mariazy | Averina\n";
        let rites = parse("flm", text, &mut report);
        let found: Vec<_> = rites
            .iter()
            .map(|(rite, service)| (rite.group.as_deref(), &*rite.document, &*service.title))
            .collect();
        assert_eq!(
            found,
            [
                (Some("Batisa"), "zaza/flm", "Batisan-jaza"),
                (Some("Fanambadiana"), "mariazy/flm", "Tsodrano"),
            ]
        );
        let sung = &rites[0].1.sections;
        assert_eq!(sung.last().unwrap().slots[0].themes[0], "baptism");
        assert_eq!(report.fault_count(), 1);
    }
}
