pub mod annotations;
pub mod books;
mod corrections_table;
pub mod headings;
mod misprints_table;
pub mod model;
pub mod mybible;
pub mod page_layout;
mod punctuation;
mod punctuation_table;
pub mod repairs;

use crate::citation_style::uniform_note;
use crate::corrections;
use crate::report::Report;
use corrections_table::CORRECTIONS;
use misprints_table::MISPRINTS;
use model::{Book, Chapter, Verse};
use mybible::{RawBook, RawChapter};
use punctuation_table::PUNCTUATION;
use regex::Regex;
use repairs::Tags;
use std::borrow::Cow;
use std::sync::LazyLock;

static MISSING_SPACE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(\p{Ll})([.!?;:])(\p{Lu})").expect("regex valide"));

/// La source recopie le dernier verset de chaque chapitre à la fin de l’avant-dernier.
pub fn strip_duplicated_tail(chapter: &mut RawChapter) -> usize {
    let keys: Vec<u32> = chapter.keys().copied().collect();
    let mut fixed = 0;
    for pair in keys.windows(2) {
        let next = chapter[&pair[1]].clone();
        let cur = chapter.get_mut(&pair[0]).expect("clé existante");
        if !next.trim().is_empty() && cur.len() > next.len() && cur.ends_with(&next) {
            cur.truncate(cur.len() - next.len());
            fixed += 1;
        }
    }
    fixed
}

fn join_heading(a: Option<String>, b: Option<String>) -> Option<String> {
    match (a, b) {
        (Some(a), Some(b)) => Some(format!("{a} — {b}")),
        (a, b) => a.or(b),
    }
}

fn repair_source<'a>(
    book: &'static str,
    (chapter, verse): (u32, u32),
    raw: &'a str,
    loc: &str,
    report: &mut Report,
) -> Cow<'a, str> {
    let mut text = Cow::Borrowed(raw);
    for table in [CORRECTIONS, PUNCTUATION, MISPRINTS] {
        match corrections::apply(table, &(book, chapter, verse), &text) {
            Ok(Some(corrected)) => {
                report.fixed("Baiboly : correction ponctuelle de la source");
                text = Cow::Owned(corrected);
            }
            Ok(None) => {}
            Err(expected) => report.review("Baiboly : correction sans objet", loc, expected),
        }
    }
    if let Some(cleaned) = repairs::strip_stray_digits(&text) {
        report.fixed("Baiboly : chiffre parasite retiré");
        text = Cow::Owned(cleaned);
    }
    text
}

pub fn build(raw_books: Vec<RawBook>, report: &mut Report) -> Vec<Book> {
    let mut books = Vec::new();
    for (order, mut raw) in raw_books.into_iter().enumerate() {
        let Some(meta) = books::by_mybible(raw.number) else {
            report.review(
                "Baiboly : livre inconnu",
                raw.number.to_string(),
                raw.long_name,
            );
            continue;
        };
        let mut pending: Option<String> = None;
        let mut chapters = Vec::new();
        for (&c, raw_ch) in raw.chapters.iter_mut() {
            for _ in 0..strip_duplicated_tail(raw_ch) {
                report.fixed("Baiboly : dernier verset recopié dans l’avant-dernier, retiré");
            }
            let expected: Vec<u32> = (1..=raw_ch.len() as u32).collect();
            if raw_ch.keys().copied().collect::<Vec<_>>() != expected {
                report.review(
                    "Baiboly : numérotation",
                    format!("{} {c}", meta.abbrev),
                    "versets manquants ou en trop",
                );
            }
            let mut verses = Vec::new();
            for (&v, raw_text) in raw_ch.iter() {
                let loc = format!("{} {c}:{v}", meta.abbrev);
                let source = repair_source(meta.osis, (c, v), raw_text, &loc, report);
                let (p, tags) = annotations::parse(&source);
                match tags {
                    Tags::Clean => {}
                    Tags::Repaired => report.fixed("Baiboly : balise de note réparée"),
                    Tags::Damaged => {
                        report.review("Baiboly : balises de note abîmées", &loc, raw_text.clone())
                    }
                }
                if let Some(mid) = &p.mid_heading {
                    report.review(
                        "Baiboly : intertitre au milieu d’un verset",
                        &loc,
                        mid.clone(),
                    );
                }
                let lead = join_heading(p.lead_heading, p.mid_heading);
                if pending.is_some() && lead.is_some() {
                    report.review("Baiboly : deux intertitres consécutifs", &loc, "fusionnés");
                }
                let heading = join_heading(pending.take(), lead);
                if heading.is_some() {
                    report.fixed("Baiboly : intertitre séparé du texte");
                }
                pending = p.trail_heading;
                let tidied = punctuation::tidy(&p.text);
                if tidied != p.text {
                    report.fixed("Baiboly : ponctuation resserrée");
                }
                let text = MISSING_SPACE.replace_all(&tidied, "$1$2 $3").into_owned();
                if text != tidied {
                    report.fixed("Baiboly : espace manquante après ponctuation");
                    report.review(
                        "Baiboly : espace ajoutée après ponctuation",
                        &loc,
                        text.clone(),
                    );
                }
                if text.chars().any(|ch| "ÄÖÜäöü".contains(ch)) {
                    report.review("Baiboly : caractère inhabituel", &loc, text.clone());
                }
                for _ in &p.notes {
                    report.fixed("Baiboly : note de traduction séparée du texte");
                }
                verses.push(Verse {
                    n: v,
                    text,
                    heading,
                    notes: p.notes.iter().map(|n| uniform_note(n)).collect(),
                    breaks: Vec::new(),
                });
            }
            chapters.push(Chapter { n: c, verses });
        }
        if let Some(h) = pending {
            report.review("Baiboly : intertitre en fin de livre", meta.abbrev, h);
        }
        books.push(Book {
            id: meta.osis,
            order: order + 1,
            testament: if raw.number < 470 { "OT" } else { "NT" },
            name: meta.name,
            title: books::title(meta),
            abbrev: meta.abbrev,
            aliases: meta.aliases,
            chapters,
        });
    }
    books
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn duplicated_last_verse_is_stripped() {
        let mut ch = RawChapter::from([
            (1, "A.".to_owned()),
            (2, "B dia nisy izany.Ary C.".to_owned()),
            (3, "Ary C.".to_owned()),
        ]);
        assert_eq!(strip_duplicated_tail(&mut ch), 1);
        assert_eq!(ch[&2], "B dia nisy izany.");
        assert_eq!(ch[&3], "Ary C.");
    }
}
