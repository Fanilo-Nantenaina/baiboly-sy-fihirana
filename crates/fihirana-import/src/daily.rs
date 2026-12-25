//! Choix des versets du jour : une référence par ligne, sous le temps de l’Église où elle est lue.

use crate::bible::model::Book;
use crate::report::Report;
use fihirana_core::daily::{Pick, Picks};
use fihirana_core::model::BreakKind;
use fihirana_core::moments::Moment;
use fihirana_core::reference::{BookIndex, parse as ranges};
use fihirana_core::text::fold;

const CATEGORY: &str = "Verset du jour : absent de cette Baiboly";
const EVERY_DAY: &str = "andavanandro";
/// Débuts des titres imprimés dans le premier verset d’un psaume.
const TITLES: [&str; 7] = [
    "ho an ny mpiventy hira",
    "salamo",
    "nataon i",
    "fihirana",
    "fivavak i",
    "maskila",
    "miktama",
];

fn season(name: &str) -> Option<Moment> {
    serde_json::from_value(name.into()).ok()
}

/// Longueur du titre qui précède le premier vers.
fn title(book: &Book, chapter: u32, verse: u32) -> Option<u32> {
    if book.id != "PSA" || verse != 1 {
        return None;
    }
    let chapter = book.chapters.iter().find(|c| c.n == chapter)?;
    let verse = chapter.verses.iter().find(|v| v.n == verse)?;
    let opening = fold(&verse.text);
    let printed = TITLES.iter().any(|title| opening.starts_with(title));
    let mut lines = verse.breaks.iter().filter(|b| b.kind == BreakKind::Line);
    let first = lines.find(|b| b.at > 0)?;
    printed.then_some(first.at)
}

fn pick(reference: &str, books: &[Book], index: &BookIndex) -> Option<Pick> {
    let found = ranges(reference, index)?;
    let [range] = found.as_slice() else {
        return None;
    };
    let book = books.iter().find(|b| b.id == range.book)?;
    let (chapter, verse) = (range.from.0, range.from.1?);
    let verses = &book.chapters.iter().find(|c| c.n == chapter)?.verses;
    let last = range.to.1.unwrap_or(verse);
    (verse..=last)
        .all(|n| verses.iter().any(|v| v.n == n))
        .then(|| Pick {
            reference: reference.to_owned(),
            title: title(book, chapter, verse),
        })
}

pub fn parse(text: &str, books: &[Book], index: &BookIndex, report: &mut Report) -> Vec<Picks> {
    let mut lists: Vec<Picks> = Vec::new();
    for line in text.lines().map(str::trim) {
        if line.is_empty() || line.starts_with('#') {
            continue;
        }
        if let Some(name) = line.strip_prefix("==").map(str::trim) {
            let season = season(name);
            if season.is_none() && name != EVERY_DAY {
                report.review("Verset du jour : temps inconnu", name, line);
            }
            lists.push(Picks {
                season,
                verses: Vec::new(),
            });
        } else if let Some(list) = lists.last_mut() {
            match pick(line, books, index) {
                Some(found) => list.verses.push(found),
                None => report.review(CATEGORY, "andininy", line),
            }
        }
    }
    lists
}
