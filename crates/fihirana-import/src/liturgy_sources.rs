//! Ce qu’une liturgie tire des autres livres : les passages qu’elle cite, les chants qu’elle propose.

use crate::bible::model::Book;
use crate::citation_style::citations;
use crate::hymns::model::Hymnal;
use crate::report::Report;
use fihirana_core::liturgy::{ProposedHymn, Quoted, Service};
use fihirana_core::reference::{BookIndex, parse as ranges};
use regex::Regex;
use std::sync::LazyLock;

static HALF_VERSE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(\d)[a-c]\b").expect("regex valide"));

pub struct Library<'a> {
    pub books: &'a [Book],
    pub index: &'a BookIndex,
    /// Recueil que désigne un numéro seul.
    pub hymnal: Option<&'a Hymnal>,
}

impl Library<'_> {
    /// Un livre absent de cette Baiboly n’est pas un renvoi ; un verset absent est une faute.
    fn exists(&self, query: &str) -> Option<bool> {
        let found = ranges(query, self.index)?;
        Some(found.iter().all(|range| {
            let book = self.books.iter().find(|b| b.id == range.book);
            book.is_some_and(|b| b.contains(range.from) && b.contains(range.to))
        }))
    }

    fn proposes(&self, ProposedHymn { number, stanzas }: &ProposedHymn) -> bool {
        let hymn = self
            .hymnal
            .and_then(|h| h.hymns.iter().find(|hymn| hymn.number == *number));
        hymn.is_some_and(|hymn| {
            let sung = |n| hymn.stanzas.iter().any(|stanza| stanza.n == n);
            stanzas.iter().copied().all(sung)
        })
    }

    fn quoted(&self, line: usize, text: &str, report: &mut Report, location: &str) -> Vec<Quoted> {
        let mut links = Vec::new();
        for found in citations(text) {
            let query = HALF_VERSE
                .replace_all(found.as_str(), "$1")
                .replace(" sy ", " ; ");
            match self.exists(&query) {
                Some(true) => links.push(Quoted {
                    line,
                    at: text[..found.start()].chars().count(),
                    len: found.as_str().chars().count(),
                    query,
                }),
                Some(false) => {
                    report.fault("Litorjia : verset introuvable", location, found.as_str());
                }
                None => {}
            }
        }
        links
    }

    pub fn complete(&self, services: &mut [Service], report: &mut Report) {
        for service in services {
            for section in &mut service.sections {
                let location = format!("{} › {}", service.title, section.title);
                for step in &mut section.steps {
                    let lines = step.lines.iter().enumerate();
                    step.links = lines
                        .flat_map(|(line, text)| self.quoted(line, text, report, &location))
                        .collect();
                }
                let proposed = section.slots.iter().flat_map(|slot| &slot.hymns);
                for hymn in proposed.filter(|hymn| !self.proposes(hymn)) {
                    let detail = format!("{} {:?}", hymn.number, hymn.stanzas);
                    report.fault("Litorjia : chant introuvable", &location, detail);
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::bible::model::{Chapter, Verse};
    use crate::echoes::names;
    use crate::hymns::model::{Hymn, Stanza};
    use crate::litorjia::parse;

    fn john() -> Book {
        let verse = |n| Verse {
            n,
            text: String::new(),
            heading: None,
            notes: vec![],
            breaks: vec![],
        };
        Book {
            id: "JHN",
            order: 43,
            testament: "NT",
            name: "Jaona",
            title: "Jaona".into(),
            abbrev: "Jao",
            aliases: &[],
            chapters: vec![Chapter {
                n: 1,
                verses: (1..=51).map(verse).collect(),
            }],
        }
    }

    fn hymnal() -> Hymnal {
        let stanza = |n| Stanza {
            n,
            heading: None,
            lines: vec![],
            refrain_after: false,
        };
        Hymnal {
            id: "ffpm",
            name: "Fihirana FFPM",
            abbrev: "ffpm",
            paged: false,
            hymns: vec![Hymn {
                number: 242,
                section: None,
                title: None,
                subtitle: None,
                note: None,
                author: None,
                first_line: String::new(),
                stanzas: (1..=5).map(stanza).collect(),
                refrain: None,
                refrain_first: false,
                twin: false,
                also: vec![],
            }],
        }
    }

    fn completed(text: &str) -> (Vec<Service>, usize) {
        let books = [john()];
        let index = BookIndex::new(&names(&books));
        let hymnal = hymnal();
        let library = Library {
            books: &books,
            index: &index,
            hymnal: Some(&hymnal),
        };
        let mut report = Report::default();
        let mut services = parse(text, &mut report);
        library.complete(&mut services, &mut report);
        (services, report.fault_count())
    }

    #[test]
    fn quoted_passages_can_be_opened() {
        let text = "=== FANAO\n== TENY\nP: Hoy izy: / « Indro » (Jao. 1, 29b sy 1, 41).\n";
        let (services, faults) = completed(text);
        let [link] = services[0].sections[0].steps[0].links.as_slice() else {
            panic!("un seul renvoi");
        };
        assert_eq!((link.line, link.at, link.len), (1, 11, 18));
        assert_eq!(link.query, "Jao. 1:29 ; 1:41");
        assert_eq!(faults, 0);
    }

    #[test]
    fn misprinted_places_are_reported() {
        let (services, faults) =
            completed("=== FANAO\n== TENY\n! Jao. 1:61 ; Mat. 1:1.\n@ hira: 242:4 ; 242:9 ; 999\n");
        assert!(services[0].sections[0].steps[0].links.is_empty());
        assert_eq!(faults, 3);
    }
}
