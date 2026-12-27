//! Références telles que chacun les écrit — « Iz. 5,1-7. », « 1Pet. 4. 1-6 », « Lioka13.22-30 » —
//! ramenées à l’écriture de l’app : « Isa. 5:1-7 ».

use fihirana_core::model::Book;
use fihirana_core::reference::BookIndex;
use fihirana_core::text::fold;
use regex_lite::Regex;
use std::sync::LazyLock;

static DOTTED: LazyLock<Regex> = LazyLock::new(|| Regex::new(r"(\d)\.(\d)").expect("regex valide"));

const SHORTEST_NAME: usize = 3;

const NAMES: [(&str, &str); 36] = [
    ("am", "AMO"),
    ("det", "DEU"),
    ("dn", "DAN"),
    ("dt", "DEU"),
    ("ez", "EZK"),
    ("fan", "NUM"),
    ("fi", "PHP"),
    ("fitipiana", "PHP"),
    ("fm", "PHM"),
    ("ga", "GAL"),
    ("iz", "ISA"),
    ("jb", "JOB"),
    ("jen", "GEN"),
    ("jl", "JOL"),
    ("jo", "JHN"),
    ("1jo", "1JN"),
    ("2jo", "2JN"),
    ("3jo", "3JN"),
    ("job", "JOB"),
    ("lk", "LUK"),
    ("mk", "MRK"),
    ("mpits", "JDG"),
    ("1mpa", "1KI"),
    ("2mpa", "2KI"),
    ("1mpanj", "1KI"),
    ("2mpanj", "2KI"),
    ("mt", "MAT"),
    ("os", "HOS"),
    ("ph", "PHP"),
    ("1pi", "1PE"),
    ("2pi", "2PE"),
    ("sof", "ZEP"),
    ("tt", "TIT"),
    ("za", "ZEC"),
    ("mpito", "ECC"),
    ("jod", "JUD"),
];

/// Livres que la Baiboly de 1865 ne contient pas.
const ABSENT: [(&str, &str); 8] = [
    ("fah", "Fahendrena"),
    ("ekl", "Eklesiastika"),
    ("si", "Eklesiastika"),
    ("ba", "Baroka"),
    ("tob", "Tobia"),
    ("jdt", "Jodita"),
    ("1mak", "I Makabeo"),
    ("2mak", "II Makabeo"),
];

/// Psaumes dont le titre compte pour un ou deux versets en hébreu, et pour aucun ici.
const TITLED: [u32; 59] = [
    3, 4, 5, 6, 7, 8, 9, 12, 13, 18, 19, 20, 21, 22, 30, 31, 34, 36, 38, 39, 40, 41, 42, 44, 45,
    46, 47, 48, 49, 53, 55, 56, 57, 58, 59, 61, 62, 63, 64, 65, 67, 68, 69, 70, 75, 76, 77, 80, 81,
    83, 84, 85, 88, 89, 92, 102, 108, 140, 142,
];
const LONG_TITLED: [u32; 4] = [51, 52, 54, 60];

#[derive(Clone, Copy, PartialEq, Debug)]
pub enum Numbering {
    /// Celle de la Baiboly de 1865.
    Malagasy,
    /// Celle des lectionnaires catholiques : le titre d’un psaume est un verset.
    Hebrew,
}

#[derive(Clone, PartialEq, Debug)]
pub struct Tidy {
    pub reference: String,
    pub absent: bool,
}

type Place = (u32, u32);

#[derive(Clone, Copy, PartialEq, Debug)]
enum Token {
    Number(u32),
    Mark(char),
}

pub struct Reader<'a> {
    books: &'a [Book],
    index: BookIndex,
}

fn split_name(input: &str) -> Option<(String, &str)> {
    let after_number = input
        .trim_start()
        .trim_start_matches(|c: char| c.is_ascii_digit());
    let number = &input.trim_start()[..input.trim_start().len() - after_number.len()];
    let digits = after_number.find(|c: char| c.is_ascii_digit())?;
    let name: String = fold(&after_number[..digits]).replace(' ', "");
    (!name.is_empty()).then(|| (format!("{number}{name}"), &after_number[digits..]))
}

/// Les lettres d’un demi-verset (« 14a ») sont laissées de côté : l’app montre le verset entier.
fn tokens(location: &str) -> Vec<Token> {
    let mut out: Vec<Token> = Vec::new();
    let mut number: Option<u32> = None;
    for c in location.chars().chain([' ']) {
        if let Some(digit) = c.to_digit(10) {
            number = Some(number.unwrap_or(0) * 10 + digit);
            continue;
        }
        out.extend(number.take().map(Token::Number));
        let mark = match c {
            '–' | '—' | '-' => '-',
            ',' | '.' | ':' | ';' => c,
            _ => continue,
        };
        match out.last_mut() {
            Some(Token::Mark(last)) => {
                if *last != '-' {
                    *last = mark;
                }
            }
            Some(Token::Number(_)) => out.push(Token::Mark(mark)),
            None => {}
        }
    }
    while matches!(out.last(), Some(Token::Mark(_))) {
        out.pop();
    }
    out
}

/// Le premier signe après le premier nombre sépare toujours chapitre et verset.
fn verses(tokens: &[Token], single_chapter: bool) -> Option<Vec<(Place, Place)>> {
    let chapter_mark = match tokens.get(1) {
        Some(Token::Mark(mark @ (',' | '.' | ':'))) if !single_chapter => Some(*mark),
        _ if single_chapter => None,
        _ => return None,
    };
    let mut out: Vec<(Place, Place)> = Vec::new();
    let mut chapter = 1;
    let mut ranged = false;
    let mut at = 0;
    while let Some(Token::Number(n)) = tokens.get(at) {
        let mark = match tokens.get(at + 1) {
            Some(Token::Mark(mark)) => Some(*mark),
            _ => None,
        };
        if mark.is_some() && mark == chapter_mark {
            chapter = *n;
        } else if ranged {
            out.last_mut()?.1 = (chapter, *n);
            ranged = false;
        } else {
            out.push(((chapter, *n), (chapter, *n)));
        }
        ranged |= mark == Some('-');
        at += 2;
    }
    (at > tokens.len() && !out.is_empty()).then_some(out)
}

fn merged(ranges: Vec<(Place, Place)>) -> Vec<(Place, Place)> {
    let mut out: Vec<(Place, Place)> = Vec::new();
    for (from, to) in ranges {
        match out.last_mut() {
            Some((start, end)) if end.0 == from.0 && *start <= from && from.1 <= end.1 + 1 => {
                *end = to.max(*end);
            }
            _ => out.push((from, to)),
        }
    }
    out
}

fn written(ranges: &[(Place, Place)]) -> String {
    let mut out = String::new();
    let mut chapter = 0;
    for &((c, v), (c2, v2)) in ranges {
        if chapter == 0 {
            out += &format!("{c}:{v}");
        } else if c == chapter {
            out += &format!(", {v}");
        } else {
            out += &format!("\u{202F}; {c}:{v}");
        }
        if c2 != c {
            out += &format!("-{c2}:{v2}");
        } else if v2 != v {
            out += &format!("-{v2}");
        }
        chapter = c2;
    }
    out
}

/// Une version antérieure écrivait « Sal. 57.7-11 » dans les lectures qu’elle a gardées.
pub fn respelled(reference: &str) -> String {
    DOTTED.replace_all(reference, "$1:$2").into_owned()
}

fn untitled((psalm, verse): Place) -> Place {
    let title = if LONG_TITLED.contains(&psalm) {
        2
    } else {
        u32::from(TITLED.contains(&psalm))
    };
    (psalm, verse.saturating_sub(title).max(1))
}

impl<'a> Reader<'a> {
    pub fn new(books: &'a [Book]) -> Self {
        Self {
            books,
            index: BookIndex::new(books),
        }
    }

    pub fn index(&self) -> &BookIndex {
        &self.index
    }

    fn book(&self, name: &str) -> Option<&Book> {
        let named = |id: &str| self.books.iter().find(|b| b.id == id);
        if let Some((_, id)) = NAMES.iter().find(|(known, _)| *known == name) {
            return named(id);
        }
        let digits = name.len() - name.trim_start_matches(|c: char| c.is_ascii_digit()).len();
        self.index
            .resolve(name)
            .or_else(|| self.index.resolve(&format!("1{}", name.strip_prefix('i')?)))
            .or_else(|| {
                (digits + SHORTEST_NAME..name.len())
                    .rev()
                    .find_map(|end| self.index.resolve(&name[..end]))
            })
            .and_then(|id| named(&id))
    }

    pub fn tidy(&self, input: &str, numbering: Numbering) -> Option<Tidy> {
        let (name, location) = split_name(input)?;
        if let Some((_, absent)) = ABSENT.iter().find(|(known, _)| *known == name) {
            let ranges = merged(verses(&tokens(location), false)?);
            return Some(Tidy {
                reference: format!("{absent} {}", written(&ranges)),
                absent: true,
            });
        }
        let book = self.book(&name)?;
        let mut ranges = verses(&tokens(location), book.chapters == 1)?;
        if numbering == Numbering::Hebrew && book.id == "PSA" {
            for (from, to) in &mut ranges {
                (*from, *to) = (untitled(*from), untitled(*to));
            }
        }
        Some(Tidy {
            reference: format!("{}. {}", book.abbrev, written(&merged(ranges))),
            absent: false,
        })
    }

    pub fn testament(&self, reference: &str) -> Option<&str> {
        let ranges = fihirana_core::reference::parse(reference, &self.index)?;
        let book = self.books.iter().find(|b| b.id == ranges[0].book)?;
        Some(match (book.testament.as_str(), book.id.as_str()) {
            (_, "MAT" | "MRK" | "LUK" | "JHN") => "Filazantsara",
            ("OT", _) => "Testamenta Taloha",
            _ => "Epistily",
        })
    }
}

#[cfg(test)]
pub(crate) mod tests {
    use super::*;

    pub(crate) fn books() -> Vec<Book> {
        [
            ("PSA", "Salamo", "Sal", 150, "OT"),
            ("ISA", "Isaia", "Isa", 66, "OT"),
            ("DEU", "Deoteronomia", "Deo", 34, "OT"),
            ("MAL", "Malakia", "Mal", 3, "OT"),
            ("LUK", "Lioka", "Lio", 24, "NT"),
            ("ACT", "Asan’ny Apostoly", "Asa", 28, "NT"),
            ("PHP", "Filipiana", "Fil", 4, "NT"),
            ("1SA", "I Samoela", "I Sam", 31, "OT"),
            ("1PE", "I Petera", "I Pet", 5, "NT"),
            ("JUD", "Joda", "Jod", 1, "NT"),
            ("EPH", "Efesiana", "Efe", 6, "NT"),
        ]
        .map(|(id, name, abbrev, chapters, testament)| Book {
            id: id.into(),
            order: 0,
            testament: testament.into(),
            name: name.into(),
            title: name.into(),
            abbrev: abbrev.into(),
            aliases: vec![],
            chapters,
        })
        .into()
    }

    #[test]
    fn every_way_of_writing_a_reference() {
        let books = books();
        let reader = Reader::new(&books);
        for (input, expected) in [
            ("Malakia 3. 19-24", "Mal. 3:19-24"),
            ("Lioka13.22-30", "Lio. 13:22-30"),
            ("1Pet. 4. 1-6", "I Pet. 4:1-6"),
            ("ISam. 3. 1", "I Sam. 3:1"),
            ("iSa 6. 1-8", "Isa. 6:1-8"),
            ("Isa. 65, 17 - 25", "Isa. 65:17-25"),
            ("Efe.siana 6. 23-24", "Efe. 6:23-24"),
            ("Deoteoronomia 26. 5-11", "Deo. 26:5-11"),
            ("Asan'ny Apotoly 2.1-4", "Asa. 2:1-4"),
            ("Joda 17-23", "Jod. 1:17-23"),
            (
                "Iz. 63:16b-17,19b,64:2b-7,",
                "Isa. 63:16-17, 19\u{202F}; 64:2-7",
            ),
            ("Iz. 40,1-5.9-11.", "Isa. 40:1-5, 9-11"),
            ("Lk. 7, 36 – 8, 3", "Lio. 7:36-8:3"),
            ("Fi. 4,12-14.19-20.", "Fil. 4:12-14, 19-20"),
        ] {
            let tidy = reader.tidy(input, Numbering::Malagasy);
            assert_eq!(
                tidy.map(|t| t.reference).as_deref(),
                Some(expected),
                "{input}"
            );
        }
        assert!(reader.tidy("Isa 12", Numbering::Malagasy).is_none());
    }

    #[test]
    fn readings_kept_by_an_older_version_are_respelled() {
        assert_eq!(respelled("Apo. 12.7-13.1"), "Apo. 12:7-13:1");
        assert_eq!(respelled("Sal. 57:7-11"), "Sal. 57:7-11");
    }

    #[test]
    fn catholic_psalms_count_their_title() {
        let books = books();
        let reader = Reader::new(&books);
        let tidy = |input| reader.tidy(input, Numbering::Hebrew).unwrap().reference;
        assert_eq!(tidy("Sal. 98:1,2-3ab,3cd-4,"), "Sal. 98:1-4");
        assert_eq!(tidy("Sal. 80:2ac,3b,15-16"), "Sal. 80:1-2, 14-15");
        assert_eq!(tidy("Sal. 51:3-4,12"), "Sal. 51:1-2, 10");
        let absent = reader.tidy("Fah. 6,12-16.", Numbering::Hebrew).unwrap();
        assert_eq!(absent.reference, "Fahendrena 6:12-16");
        assert!(absent.absent);
    }
}
