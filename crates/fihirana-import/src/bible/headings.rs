//! Titres de l’édition imprimée que la source a perdus ou mal placés.

use super::model::Book;
use crate::report::Report;
use crate::text::clean_inline;
use std::collections::BTreeMap;

type Place = (String, u32, u32);

pub struct Headings(BTreeMap<Place, Option<String>>);

fn parse_line(line: &str) -> Option<(Place, Option<String>)> {
    let (place, title) = line.split_once(" |")?;
    let (book, reference) = place.split_once(' ')?;
    let (chapter, verse) = reference.split_once(':')?;
    Some((
        (book.to_owned(), chapter.parse().ok()?, verse.parse().ok()?),
        Some(clean_inline(title)).filter(|t| !t.is_empty()),
    ))
}

impl Headings {
    pub fn parse(source: &str, report: &mut Report) -> Self {
        let mut headings = BTreeMap::new();
        for line in source
            .lines()
            .filter(|l| !l.trim().is_empty() && !l.starts_with('#'))
        {
            match parse_line(line) {
                Some((place, title)) => {
                    headings.insert(place, title);
                }
                None => report.review("Baiboly : titre illisible", line, "ligne ignorée"),
            }
        }
        Self(headings)
    }

    pub fn apply(mut self, books: &mut [Book], report: &mut Report) {
        for book in books {
            for chapter in &mut book.chapters {
                for verse in &mut chapter.verses {
                    let place = (book.id.to_owned(), chapter.n, verse.n);
                    if let Some(title) = self.0.remove(&place) {
                        verse.heading = title;
                        report.fixed("Baiboly : titre repris de l’édition imprimée");
                    }
                }
            }
        }
        for (book, chapter, verse) in self.0.into_keys() {
            report.review(
                "Baiboly : titre sans verset",
                format!("{book} {chapter}:{verse}"),
                "ignoré",
            );
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_line_sets_or_removes_a_heading() {
        let place = |b: &str, c, v| (b.to_owned(), c, v);
        assert_eq!(
            parse_line("MAT 3:1 | Ny nataon'i Jaona Mpanao batisa"),
            Some((
                place("MAT", 3, 1),
                Some("Ny nataon’i Jaona Mpanao batisa".into())
            ))
        );
        assert_eq!(parse_line("GEN 8:18 |"), Some((place("GEN", 8, 18), None)));
        assert_eq!(parse_line("GEN 8 | Ny safodrano"), None);
    }
}
