use crate::model::{Link, PassageVerse};
use crate::reference::{self, BookIndex, Range};

const SEE: [&str; 3] = ["izahao ", "izaho ", "; "];
const LONGEST: usize = 6;

/// Livre où se trouve le renvoi, sous-entendu dans « izahao xvi. 6 ».
pub struct Place<'a> {
    pub book_name: &'a str,
    pub index: &'a BookIndex,
}

struct Citation<'a> {
    shown: &'a str,
    query: String,
    ranges: Vec<Range>,
}

pub fn roman(word: &str) -> Option<u32> {
    let mut total = 0;
    let mut last = 0;
    for c in word.chars().rev() {
        let value = match c.to_ascii_lowercase() {
            'i' => 1,
            'v' => 5,
            'x' => 10,
            'l' => 50,
            'c' => 100,
            _ => return None,
        };
        total = if value < last {
            u32::checked_sub(total, value)?
        } else {
            total + value
        };
        last = last.max(value);
    }
    (total > 0).then_some(total)
}

fn arabic_chapters(text: &str) -> String {
    text.split_inclusive(['.', ' '])
        .map(|part| {
            let number = part.strip_suffix('.').and_then(roman);
            number.map_or_else(|| part.to_owned(), |n| format!("{n}."))
        })
        .collect()
}

impl Place<'_> {
    fn query(&self, shown: &str, chapter: u32) -> String {
        let text = arabic_chapters(shown);
        let (before, verse) = match text.split_once("and.") {
            Some((before, verse)) => (before.trim(), Some(verse.trim())),
            None => (text.as_str(), None),
        };
        let place = match verse {
            Some(verse) if before.is_empty() => format!("{chapter}:{verse}"),
            Some(verse) => format!("{}:{verse}", before.trim_end_matches('.')),
            None => text,
        };
        if place.starts_with(|c: char| c.is_ascii_digit()) && !place.contains(char::is_alphabetic) {
            format!("{} {place}", self.book_name)
        } else {
            place
        }
    }

    fn citation<'t>(&self, text: &'t str, chapter: u32) -> Option<Citation<'t>> {
        let shown = text.trim().trim_end_matches(['.', ',', ';']);
        let query = self.query(shown, chapter);
        let ranges = reference::parse(&query, self.index)?;
        Some(Citation {
            shown,
            query,
            ranges,
        })
    }

    fn in_parentheses<'t>(&self, text: &'t str, chapter: u32) -> Vec<Citation<'t>> {
        text.split('(')
            .skip(1)
            .filter_map(|rest| self.citation(rest.split_once(')')?.0, chapter))
            .collect()
    }

    /// « Heb. herema ; izahao Lev. XXII. 28 » : le plus long renvoi après chaque repère.
    fn in_note<'t>(&self, note: &'t str, chapter: u32) -> Vec<Citation<'t>> {
        let lower = note.to_ascii_lowercase();
        let mut starts: Vec<usize> = SEE
            .iter()
            .flat_map(|mark| lower.match_indices(mark).map(|(at, _)| at + mark.len()))
            .chain([0])
            .collect();
        starts.sort_unstable();
        let mut found: Vec<Citation> = starts
            .into_iter()
            .filter_map(|start| {
                let words: Vec<&str> = note[start..].split_inclusive(' ').take(LONGEST).collect();
                (1..=words.len()).rev().find_map(|taken| {
                    let len = words[..taken].iter().map(|w| w.len()).sum::<usize>();
                    self.citation(&note[start..start + len], chapter)
                })
            })
            .collect();
        found.extend(self.in_parentheses(note, chapter));
        found
    }
}

/// Renvois du livre dont `known` confirme que le passage existe.
pub fn links(verse: &PassageVerse, place: &Place, known: impl Fn(&Range) -> bool) -> Vec<Link> {
    let PassageVerse { chapter, verse, .. } = verse;
    let in_text = place.in_parentheses(&verse.text, *chapter);
    let mut found = vec![(None, verse.text.as_str(), in_text)];
    for (rank, note) in verse.notes.iter().enumerate() {
        found.push((Some(rank as u32), note, place.in_note(note, *chapter)));
    }
    found
        .into_iter()
        .flat_map(|(note, text, citations)| {
            citations
                .into_iter()
                .map(move |citation| (note, text, citation))
        })
        .filter(|(_, _, citation)| citation.ranges.iter().all(&known))
        .map(|(note, text, Citation { shown, query, .. })| {
            let before = shown.as_ptr() as usize - text.as_ptr() as usize;
            Link {
                note,
                at: text[..before].chars().count() as u32,
                len: shown.chars().count() as u32,
                query,
            }
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::model::{Book, Verse};

    fn found(text: &str, notes: &[&str]) -> Vec<(Option<u32>, String, String)> {
        let index = BookIndex::new(&[Book {
            id: "PSA".into(),
            order: 0,
            testament: "OT".into(),
            name: "Salamo".into(),
            title: "Salamo".into(),
            abbrev: "Sal".into(),
            aliases: vec![],
            chapters: 150,
        }]);
        let verse = PassageVerse {
            chapter: 7,
            verse: Verse {
                n: 1,
                text: text.into(),
                heading: None,
                notes: notes.iter().map(|n| n.to_string()).collect(),
                breaks: vec![],
            },
            links: vec![],
        };
        let place = Place {
            book_name: "Salamo",
            index: &index,
        };
        links(&verse, &place, |range| range.from.0 <= 150)
            .into_iter()
            .map(|link| {
                let source = link.note.map_or(text, |i| notes[i as usize]);
                let shown: String = source
                    .chars()
                    .skip(link.at as usize)
                    .take(link.len as usize)
                    .collect();
                (link.note, shown, link.query)
            })
            .collect()
    }

    fn link(note: Option<u32>, shown: &str, query: &str) -> (Option<u32>, String, String) {
        (note, shown.into(), query.into())
    }

    #[test]
    fn only_existing_references_become_links() {
        assert_eq!(
            found("Raha hitý ( Sal. 95. 11.) izy (dia Izy) (Sal. 900. 1)", &[]),
            [link(None, "Sal. 95. 11", "Sal. 95. 11")]
        );
    }

    #[test]
    fn notes_point_to_other_verses() {
        let notes = [
            "Na: ilay",
            "Sal.2.7",
            "Heb. herema ; izahao Sal. XXII. 28",
            "Izahao xviii.46. Ny dikan’ny teny",
            "Izahao and. 14",
            "Izahao i. and. 19",
        ];
        assert_eq!(
            found("Izy", &notes),
            [
                link(Some(1), "Sal.2.7", "Sal.2.7"),
                link(Some(2), "Sal. XXII. 28", "Sal. 22. 28"),
                link(Some(3), "xviii.46", "Salamo 18.46"),
                link(Some(4), "and. 14", "Salamo 7:14"),
                link(Some(5), "i. and. 19", "Salamo 1:19"),
            ]
        );
    }
}
