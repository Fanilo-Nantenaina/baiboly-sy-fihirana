//! Retours à la ligne relevés dans l’édition imprimée, repérés par le rang du mot dans le verset.

use super::model::Book;
use crate::report::Report;
use crate::text::is_left_open;
use fihirana_core::model::{BreakKind, LineBreak};
use std::collections::HashMap;

type Place = (String, u32, u32);

#[derive(Debug, Default)]
pub struct PageLayout(HashMap<Place, Vec<(usize, BreakKind)>>);

fn parse_break(token: &str) -> Option<(usize, BreakKind)> {
    let (rank, kind) = token.split_at_checked(token.len().checked_sub(1)?)?;
    let kind = match kind {
        "p" => BreakKind::Paragraph,
        "l" => BreakKind::Line,
        "s" => BreakKind::Stanza,
        _ => return None,
    };
    Some((rank.parse().ok()?, kind))
}

fn parse_line(line: &str) -> Option<(Place, Vec<(usize, BreakKind)>)> {
    let (place, breaks) = line.split_once(" | ")?;
    let (book, reference) = place.split_once(' ')?;
    let (chapter, verse) = reference.split_once(':')?;
    let breaks = breaks.split(' ').map(parse_break).collect::<Option<_>>()?;
    Some((
        (book.to_owned(), chapter.parse().ok()?, verse.parse().ok()?),
        breaks,
    ))
}

/// Position, en caractères, du début de chaque mot ; la ponctuation ouvrante suit son mot.
fn word_starts(text: &str) -> Vec<usize> {
    let mut starts = Vec::new();
    let mut opening = None;
    let mut in_word = false;
    for (at, c) in text.chars().enumerate() {
        if c.is_alphabetic() {
            if !in_word {
                starts.push(opening.unwrap_or(at));
            }
            opening = None;
        } else if matches!(c, '(' | '[' | '«' | '“') {
            opening = opening.or(Some(at));
        } else if !c.is_whitespace() {
            opening = None;
        }
        in_word = c.is_alphabetic();
    }
    starts
}

/// Un paragraphe ne commence pas au milieu d’une phrase, ni un vers après « ny » ou « sy ».
fn cuts_a_phrase(before: &str, kind: BreakKind) -> bool {
    let before = before.trim_end();
    let unfinished = before.ends_with(|c: char| c == ',' || c.is_alphabetic());
    let after_reference = before.ends_with("),");
    is_left_open(before) || (kind == BreakKind::Paragraph && unfinished && !after_reference)
}

impl PageLayout {
    pub fn parse(source: &str, report: &mut Report) -> Self {
        let mut layout = HashMap::new();
        for line in source
            .lines()
            .filter(|l| !l.is_empty() && !l.starts_with('#'))
        {
            match parse_line(line) {
                Some((place, breaks)) => {
                    layout.insert(place, breaks);
                }
                None => report.review("Baiboly : mise en page illisible", line, "ligne ignorée"),
            }
        }
        Self(layout)
    }

    pub fn apply(&self, books: &mut [Book], report: &mut Report) {
        for book in books {
            for chapter in &mut book.chapters {
                for verse in &mut chapter.verses {
                    let place = (book.id.to_owned(), chapter.n, verse.n);
                    let Some(breaks) = self.0.get(&place) else {
                        continue;
                    };
                    let starts = word_starts(&verse.text);
                    for &(rank, kind) in breaks {
                        let Some(&start) = starts.get(rank) else {
                            report.review(
                                "Baiboly : retour à la ligne hors du verset",
                                format!("{} {}:{}", book.abbrev, chapter.n, verse.n),
                                format!("mot {rank}"),
                            );
                            continue;
                        };
                        let at = if rank == 0 { 0 } else { start as u32 };
                        let before: String = verse.text.chars().take(at as usize).collect();
                        if cuts_a_phrase(&before, kind) {
                            report.review(
                                "Baiboly : phrase coupée par un retour à la ligne",
                                format!("{} {}:{}", book.abbrev, chapter.n, verse.n),
                                before,
                            );
                        }
                        verse.breaks.push(LineBreak { at, kind });
                        report.fixed("Baiboly : retour à la ligne repris de l’édition imprimée");
                    }
                }
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_line_gives_word_ranks() {
        assert_eq!(
            parse_line("GEN 4:23 | 0p 7l"),
            Some((
                ("GEN".into(), 4, 23),
                vec![(0, BreakKind::Paragraph), (7, BreakKind::Line)]
            ))
        );
        assert_eq!(parse_line("GEN 4:23 | 0x"), None);
        assert_eq!(parse_line("GEN 4:23"), None);
    }

    #[test]
    fn a_break_never_cuts_a_phrase() {
        assert!(cuts_a_phrase("Ary nony maraina ny ", BreakKind::Line));
        assert!(cuts_a_phrase("Ary Hirama, ", BreakKind::Paragraph));
        assert!(!cuts_a_phrase("Ary Hirama, ", BreakKind::Line));
        assert!(!cuts_a_phrase(
            "hoe Imanoela (Isa. 7. 14), ",
            BreakKind::Paragraph
        ));
        assert!(!cuts_a_phrase("", BreakKind::Paragraph));
    }

    #[test]
    fn words_start_at_their_opening_punctuation() {
        assert_eq!(word_starts("Ny an’i Eva ; (Ary é)"), [0, 3, 6, 8, 14, 19]);
    }
}
