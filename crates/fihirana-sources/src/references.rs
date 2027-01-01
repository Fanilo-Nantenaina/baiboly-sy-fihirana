//! Références telles que chacun les écrit — « Iz. 5,1-7. », « 1Pet. 4. 1-6 », « Lioka13.22-30 » —
//! ramenées à l’écriture de l’app : « Isa. 5:1-7 ».

mod catholic;
mod location;

use fihirana_core::model::Book;
use fihirana_core::reference::BookIndex;
use fihirana_core::text::fold;
use location::{merged, verses, written};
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

/// Une version antérieure écrivait « Sal. 57.7-11 » dans les lectures qu’elle a gardées.
pub fn respelled(reference: &str) -> String {
    DOTTED.replace_all(reference, "$1:$2").into_owned()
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
        let ends = name.char_indices().map(|(at, _)| at);
        self.index
            .resolve(name)
            .or_else(|| {
                let numbered = [("iii", 3), ("ii", 2), ("i", 1)].into_iter();
                let mut names = numbered
                    .filter_map(|(roman, n)| Some(format!("{n}{}", name.strip_prefix(roman)?)));
                names.find_map(|name| self.index.resolve(&name))
            })
            .or_else(|| {
                ends.rev()
                    .take_while(|end| *end >= digits + SHORTEST_NAME)
                    .find_map(|end| self.index.resolve(&name[..end]))
            })
            .and_then(|id| named(&id))
    }

    pub fn tidy(&self, input: &str, numbering: Numbering) -> Option<Tidy> {
        let (name, location) = split_name(input)?;
        if let Some((_, absent)) = ABSENT.iter().find(|(known, _)| *known == name) {
            let ranges = merged(verses(location, false)?);
            return Some(Tidy {
                reference: format!("{absent} {}", written(&ranges)),
                absent: true,
            });
        }
        let book = self.book(&name)?;
        let mut ranges = verses(location, book.chapters == 1)?;
        let hebrew = numbering == Numbering::Hebrew;
        if hebrew && catholic::deuterocanonical(&book.id, &ranges) {
            return Some(Tidy {
                reference: format!("{} {}", book.name, written(&merged(ranges))),
                absent: true,
            });
        }
        if ranges.iter().any(|(_, to)| to.0 > book.chapters) {
            return None;
        }
        if hebrew && book.id == "PSA" {
            for (from, to) in &mut ranges {
                (*from, *to) = (catholic::untitled(*from), catholic::untitled(*to));
            }
        }
        Some(Tidy {
            reference: format!("{}. {}", book.abbrev, written(&merged(ranges))),
            absent: false,
        })
    }

    /// Un chapitre entier : « Sal 100 ».
    pub fn chapter(&self, input: &str) -> Option<String> {
        let (name, number) = split_name(input)?;
        let chapter = number.trim().parse().ok()?;
        let book = self.book(&name)?;
        let exists = (1..=book.chapters).contains(&chapter);
        exists.then(|| format!("{}. {chapter}", book.abbrev))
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
            ("DAN", "Daniela", "Dan", 12, "OT"),
            ("MAL", "Malakia", "Mal", 3, "OT"),
            ("LUK", "Lioka", "Lio", 24, "NT"),
            ("ACT", "Asan’ny Apostoly", "Asa", 28, "NT"),
            ("PHP", "Filipiana", "Fil", 4, "NT"),
            ("1SA", "I Samoela", "I Sam", 31, "OT"),
            ("1PE", "I Petera", "I Pet", 5, "NT"),
            ("2TH", "II Tesaloniana", "II Tes", 3, "NT"),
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
            ("II Tes. 3:6-13", "II Tes. 3:6-13"),
            ("Isaia 29 10-15", "Isa. 29:10-15"),
            ("iSa 6. 1-8", "Isa. 6:1-8"),
            ("Isa. 65, 17 - 25", "Isa. 65:17-25"),
            ("Efe.siana 6. 23-24", "Efe. 6:23-24"),
            ("Deoteoronomia 26. 5-11", "Deo. 26:5-11"),
            ("Asan'ny Apotoly 2.1-4", "Asa. 2:1-4"),
            ("Joda 17-23", "Jod. 1:17-23"),
            ("Joda 1. 17-23", "Jod. 1:17-23"),
            ("Lioкa 5,1-7", "Lio. 5:1-7"),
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
    }

    #[test]
    fn what_no_book_contains_is_not_a_reference() {
        let books = books();
        let reader = Reader::new(&books);
        for input in [
            "Isa 12",
            "Isa 29 10 15",
            "Lioka 25. 31-46",
            "1 Pet1.55-10",
            "Asa. 12, 112 - 17",
            "Deo 13. 17– 2",
            "Isa. 1:0",
            "Isa. 1:99999999999",
            "Isa. 99999999999:1",
            "ш 5,1-7",
            "abш 5,1-7",
        ] {
            assert_eq!(reader.tidy(input, Numbering::Malagasy), None, "{input}");
        }
    }

    #[test]
    fn a_tidy_reference_is_read_by_the_app() {
        let books = books();
        let reader = Reader::new(&books);
        for input in [
            "Joda 17-23",
            "Lk. 7, 36 – 8, 3",
            "Iz. 63:16b-17,19b,64:2b-7",
        ] {
            let Tidy { reference, .. } = reader.tidy(input, Numbering::Malagasy).unwrap();
            assert!(reader.testament(&reference).is_some(), "{reference}");
            let again = reader.tidy(&reference, Numbering::Malagasy).unwrap();
            assert_eq!(again.reference, reference);
        }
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
        let song = reader.tidy("Dn. 3:52,53,54,55,56", Numbering::Hebrew);
        let song = song.unwrap();
        assert_eq!(song.reference, "Daniela 3:52-56");
        assert!(song.absent);
        assert_eq!(tidy("Dn. 7:13-14"), "Dan. 7:13-14");
    }
}
