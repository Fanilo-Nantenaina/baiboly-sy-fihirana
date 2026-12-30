//! Retours à la ligne relevés dans l’édition imprimée, repérés par le rang du mot dans le verset et
//! par ce mot, qui trahit tout décalage.

use super::model::{Book, Verse};
use crate::report::Report;
use crate::text::is_left_open;
use fihirana_core::model::{BreakKind, LineBreak};
use std::collections::BTreeMap;

type Place = (String, u32, u32);

#[derive(Debug, PartialEq)]
struct Break {
    rank: usize,
    kind: BreakKind,
    word: String,
}

#[derive(Debug, Default)]
pub struct PageLayout(BTreeMap<Place, Vec<Break>>);

/// « 7l=Ada »
fn parse_break(token: &str) -> Option<Break> {
    let (place, word) = token.split_once('=')?;
    let (rank, kind) = place.split_at_checked(place.len().checked_sub(1)?)?;
    let kind = match kind {
        "p" => BreakKind::Paragraph,
        "l" => BreakKind::Line,
        "s" => BreakKind::Stanza,
        _ => return None,
    };
    Some(Break {
        rank: rank.parse().ok()?,
        kind,
        word: word.to_owned(),
    })
}

fn parse_line(line: &str) -> Option<(Place, Vec<Break>)> {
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

fn word_at(text: &str, start: usize) -> String {
    let after = text.chars().skip(start);
    let word = after.skip_while(|c| !c.is_alphabetic());
    word.take_while(|c| c.is_alphabetic()).collect()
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
        let mut layout = BTreeMap::new();
        for line in source
            .lines()
            .filter(|l| !l.is_empty() && !l.starts_with('#'))
        {
            match parse_line(line) {
                Some((place, breaks)) => {
                    layout.insert(place, breaks);
                }
                None => report.fault("Baiboly : mise en page illisible", line, "ligne ignorée"),
            }
        }
        Self(layout)
    }

    pub fn apply(mut self, books: &mut [Book], report: &mut Report) {
        for book in books {
            for chapter in &mut book.chapters {
                for verse in &mut chapter.verses {
                    let place = (book.id.to_owned(), chapter.n, verse.n);
                    let location = format!("{} {}:{}", book.abbrev, chapter.n, verse.n);
                    for found in self.0.remove(&place).unwrap_or_default() {
                        break_verse(verse, &found, &location, report);
                    }
                }
            }
        }
        for (book, chapter, verse) in self.0.into_keys() {
            let place = format!("{book} {chapter}:{verse}");
            report.fault("Baiboly : mise en page sans verset", place, "ignorée");
        }
    }
}

fn break_verse(verse: &mut Verse, found: &Break, location: &str, report: &mut Report) {
    let Break { rank, kind, word } = found;
    let opening = word_starts(&verse.text).get(*rank).copied();
    let read = opening.map_or_else(String::new, |at| word_at(&verse.text, at));
    let Some(opening) = opening.filter(|_| read == *word) else {
        let detail = format!("mot {rank} : « {word} » attendu, « {read} » trouvé");
        report.fault("Baiboly : retour à la ligne décalé", location, detail);
        return;
    };
    let at = if *rank == 0 { 0 } else { opening };
    let before: String = verse.text.chars().take(at).collect();
    if cuts_a_phrase(&before, *kind) {
        report.review(
            "Baiboly : phrase coupée par un retour à la ligne",
            location,
            before,
        );
    }
    verse.breaks.push(LineBreak {
        at: at as u32,
        kind: *kind,
    });
    report.fixed("Baiboly : retour à la ligne repris de l’édition imprimée");
}

#[cfg(test)]
mod tests {
    use super::*;

    fn opening(rank: usize, kind: BreakKind, word: &str) -> Break {
        Break {
            rank,
            kind,
            word: word.into(),
        }
    }

    #[test]
    fn a_break_that_no_longer_opens_on_its_word_is_a_fault() {
        let mut verse = Verse {
            n: 1,
            text: "Ary hoy izy : (Avia)".into(),
            heading: None,
            notes: vec![],
            breaks: vec![],
        };
        let mut report = Report::default();
        for (rank, word) in [(3, "Avia"), (2, "hoy"), (9, "Ary")] {
            let found = opening(rank, BreakKind::Line, word);
            break_verse(&mut verse, &found, "Gen 1:1", &mut report);
        }
        assert_eq!(verse.breaks.iter().map(|b| b.at).collect::<Vec<_>>(), [14]);
        assert_eq!(report.fault_count(), 2);
    }

    #[test]
    fn a_line_gives_word_ranks() {
        assert_eq!(
            parse_line("GEN 4:23 | 0p=Ary 7l=Ada"),
            Some((
                ("GEN".into(), 4, 23),
                vec![
                    opening(0, BreakKind::Paragraph, "Ary"),
                    opening(7, BreakKind::Line, "Ada")
                ]
            ))
        );
        assert_eq!(parse_line("GEN 4:23 | 0x=Ary"), None);
        assert_eq!(parse_line("GEN 4:23 | 0p"), None);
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
