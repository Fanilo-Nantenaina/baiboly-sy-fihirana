//! Chants catholiques : un même chant se trouve souvent dans plusieurs livres, à une page donnée.

mod marks;
mod markup;
mod misreadings;

use super::model::{Hymn, Hymnal, Stanza};
use crate::report::Report;
use crate::text::clean_inline;
use fihirana_core::model::{Hymnal as Naming, Section};
use fihirana_core::text::fold;
use markup::{Block, blocks, is_reference};
use misreadings::Tally;
use serde::Deserialize;
use std::collections::BTreeMap;

const OTHER: &str = "hh";

/// Du plus chanté au moins chanté : le premier livre qui contient un chant est celui qu’on montre.
const BOOKS: [(&str, &str); 8] = [
    ("vh", "Vavaka sy Hira"),
    ("fh", "Fihirana Hasina"),
    ("fv", "Fihirana Vaovao"),
    ("fd", "Fihirana Dera"),
    ("at", "Ankalazao ny Tompo"),
    ("ant", "Antsao ny Tompo"),
    ("kd", "Karine Dera"),
    (OTHER, "Hira hafa"),
];

#[derive(Deserialize)]
pub struct RawHymn {
    id: u32,
    title: String,
    /// Livre et page ; page zéro : elle n’est pas connue.
    books: Vec<(String, u32)>,
    categories: Vec<String>,
    text: String,
}

/// Le même chant, partout où on le trouve : le premier exemplaire d’abord.
pub type Copies = Vec<(&'static str, u32)>;

pub struct Collection {
    pub hymnals: Vec<Hymnal>,
    pub copies: Vec<Copies>,
    /// Exemplaires de chaque chant, par thème du site.
    pub themes: BTreeMap<String, Vec<(&'static str, u32)>>,
}

/// Le refrain est imprimé en gras ; un second rappel en gras ne fait que le répéter.
fn recalls(block: &Block, refrain: &[String]) -> bool {
    let (said, known) = (fold(&block.lines.join(" ")), fold(&refrain.join(" ")));
    let opening: String = said.chars().take(18).collect();
    known.starts_with(opening.trim_end())
}

fn build(raw: &RawHymn, tally: &mut Tally) -> Option<Hymn> {
    let mut blocks = blocks(&raw.text, tally);
    let mut references = Vec::new();
    for block in &mut blocks {
        while block.lines.len() == 1 && is_reference(&block.lines[0]) {
            references.push(
                block
                    .lines
                    .remove(0)
                    .trim_matches(['(', ')', '.'])
                    .to_owned(),
            );
        }
    }
    blocks.retain(|block| !block.lines.is_empty());
    let has_verses = blocks.iter().any(|b| !b.emphasised);
    let mut refrain: Option<Vec<String>> = None;
    let mut refrain_first = false;
    let mut stanzas: Vec<Stanza> = Vec::new();
    for block in blocks {
        let is_refrain = has_verses && block.emphasised && block.number.is_none();
        match &refrain {
            Some(known) if is_refrain && recalls(&block, known) => {}
            None if is_refrain => {
                refrain_first = stanzas.is_empty();
                refrain = Some(block.lines);
            }
            _ => stanzas.push(Stanza {
                n: block.number.unwrap_or(0),
                heading: None,
                lines: block.lines,
                refrain_after: false,
            }),
        }
    }
    if stanzas.is_empty() {
        return None;
    }
    let numbered = stanzas.iter().any(|s| s.n > 0);
    for stanza in &mut stanzas {
        stanza.refrain_after = refrain.is_some() && (stanza.n > 0 || !numbered);
    }
    if !numbered && stanzas.len() > 1 {
        for (rank, stanza) in stanzas.iter_mut().enumerate() {
            stanza.n = rank as u32 + 1;
        }
    }
    Some(Hymn {
        number: raw.id,
        section: raw.categories.first().map(|name| Section {
            part: clean_inline(name),
            title: None,
        }),
        title: None,
        subtitle: None,
        note: (!references.is_empty()).then(|| format!("({})", references.join(" · "))),
        author: None,
        first_line: clean_inline(&raw.title),
        stanzas,
        refrain,
        refrain_first,
        twin: false,
        also: Vec::new(),
    })
}

fn naming(id: &str, name: &str) -> Naming {
    Naming {
        id: id.into(),
        name: name.into(),
        abbrev: id.into(),
        paged: id != OTHER,
    }
}

fn places(raw: &RawHymn) -> Vec<(&'static str, u32)> {
    let mut found: Vec<(&'static str, u32)> = Vec::new();
    for (id, _) in BOOKS {
        let pages = raw
            .books
            .iter()
            .filter(|(book, page)| book == id && *page > 0);
        found.extend(pages.map(|(_, page)| (id, *page)));
    }
    found.dedup();
    if found.is_empty() {
        found.push((OTHER, raw.id));
    }
    found
}

pub fn collect(raw: &[RawHymn], report: &mut Report) -> Collection {
    let mut hymnals: BTreeMap<&str, Vec<Hymn>> = BTreeMap::new();
    let mut on_page: BTreeMap<(&str, u32), u32> = BTreeMap::new();
    let mut copies = Vec::new();
    let mut themes: BTreeMap<String, Vec<(&'static str, u32)>> = BTreeMap::new();
    let mut tally = Tally::default();
    for source in raw {
        let Some(hymn) = build(source, &mut tally) else {
            report.fault(
                "Hira katolika : sans texte",
                source.id.to_string(),
                &source.title,
            );
            continue;
        };
        let keys: Copies = places(source)
            .into_iter()
            .map(|(book, page)| {
                if book == OTHER {
                    return (book, page);
                }
                let rank = on_page.entry((book, page)).or_default();
                *rank += 1;
                (book, Naming::on_page(page, *rank - 1))
            })
            .collect();
        for theme in &source.categories {
            themes.entry(clean_inline(theme)).or_default().push(keys[0]);
        }
        let label = |&(id, number): &(&str, u32)| {
            let (_, name) = BOOKS.iter().find(|(book, _)| *book == id)?;
            Some(format!("{name} {}", naming(id, name).mark(number)))
        };
        for (rank, &(book, number)) in keys.iter().enumerate() {
            let elsewhere = keys.iter().filter(|key| **key != (book, number));
            let also: Vec<String> = elsewhere.filter_map(label).collect();
            let found = (!also.is_empty()).then(|| format!("Hita koa\u{a0}: {}", also.join(", ")));
            let note = hymn.note.iter().chain(&found).cloned().collect::<Vec<_>>();
            hymnals.entry(book).or_default().push(Hymn {
                number,
                twin: rank > 0,
                note: (!note.is_empty()).then(|| note.join(" · ")),
                also,
                ..hymn.clone()
            });
        }
        copies.push(keys);
    }
    for surprise in tally.surprises() {
        report.fault("Hira katolika : correction sans objet", "", surprise);
    }
    let hymnals = BOOKS
        .into_iter()
        .filter_map(|(id, name)| {
            let mut hymns = hymnals.remove(id)?;
            hymns.sort_by_key(|hymn| hymn.number);
            Some(Hymnal {
                id,
                name,
                abbrev: id,
                paged: id != OTHER,
                hymns,
            })
        })
        .collect();
    Collection {
        hymnals,
        copies,
        themes,
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn raw(id: u32, books: &[(&str, u32)], text: &str) -> RawHymn {
        RawHymn {
            id,
            title: "Lohateny".into(),
            books: books.iter().map(|(b, p)| ((*b).to_owned(), *p)).collect(),
            categories: vec![],
            text: text.into(),
        }
    }

    fn built(raw: &RawHymn) -> Option<Hymn> {
        build(raw, &mut Tally::default())
    }

    #[test]
    fn the_bold_refrain_opens_the_hymn() {
        let hymn = built(&raw(
            1,
            &[],
            "<strong>Hoy ny Tompo;<br> izaho</strong><br> <em>(Sal. 79)</em><br>&nbsp;<br> 1 Ry Mpiandry,<br> 'Zay mitondra;<br><br> 2- Eo aloha<br><strong>Hoy ny Tompo...</strong>",
        ))
        .unwrap();
        assert_eq!(hymn.refrain.unwrap(), ["Hoy ny Tompo\u{202f};", "izaho"]);
        assert!(hymn.refrain_first);
        assert_eq!(hymn.note.as_deref(), Some("(Sal. 79)"));
        let stanzas: Vec<_> = hymn.stanzas.iter().map(|s| (s.n, s.lines.len())).collect();
        assert_eq!(stanzas, [(1, 2), (2, 1)]);
        assert!(hymn.stanzas.iter().all(|s| s.refrain_after));
    }

    #[test]
    fn the_word_fiverenana_announces_the_refrain() {
        let hymn = built(&raw(
            1,
            &[],
            "1. Raha noana<br><br>Fiv :<br>Fitiavana<br>tsara",
        ))
        .unwrap();
        assert_eq!(hymn.refrain.unwrap(), ["Fitiavana", "tsara"]);
        assert_eq!((hymn.stanzas.len(), hymn.refrain_first), (1, false));
    }

    #[test]
    fn a_hymn_all_in_bold_has_no_refrain() {
        let hymn = built(&raw(
            1,
            &[],
            "<p><b>Aleloia</b></p><p>&nbsp;</p><p><b>Dera</b></p>",
        ))
        .unwrap();
        assert!(hymn.refrain.is_none());
        assert_eq!(hymn.stanzas.len(), 2);
    }

    #[test]
    fn a_verse_cut_after_a_linking_word_is_joined() {
        let hymn = built(&raw(
            1,
            &[],
            "miaraka amin'ny<br>soron'i Jesoa<br>ho 'zany dia<br>kanefa tsy",
        ))
        .unwrap();
        assert_eq!(
            hymn.stanzas[0].lines,
            [
                "miaraka amin’ny soron’i Jesoa",
                "ho ’zany dia",
                "kanefa tsy"
            ]
        );
    }

    #[test]
    fn hymns_sharing_a_page_follow_each_other() {
        let all = [
            raw(1, &[("fh", 9), ("vh", 12)], "a"),
            raw(2, &[("vh", 12)], "b"),
            raw(3, &[("vh", 0)], "d"),
        ];
        let found = collect(&all, &mut Report::default());
        assert_eq!(
            found.copies,
            [
                vec![("vh", 1200), ("fh", 900)],
                vec![("vh", 1201)],
                vec![("hh", 3)],
            ]
        );
        assert_eq!(found.hymnals[0].hymns[0].also, ["Fihirana Hasina 9"]);
        assert!(found.hymnals[1].hymns[0].twin);
    }
}
