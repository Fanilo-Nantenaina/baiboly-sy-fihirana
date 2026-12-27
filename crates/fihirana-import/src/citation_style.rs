//! Une seule écriture pour les renvois : « Asa. 1, 13-14 », « Asa 1 : 13-14 » et « Asa. 1. 13-14 »
//! deviennent « Asa. 1:13-14 ».

use fihirana_core::citations::roman;
use fihirana_core::reference::BOOK_NUMBERS;
use regex::{Captures, Match, Regex};
use std::sync::LazyLock;

const ABBREVIATIONS: &str = "Amo|Apo|Co|Apok|Apôk|Ap|Asa|asa|Dan|Deo|Deot|Det|Efes|Efe|Ef|Eks|Est|Ezek|Ez|\
    Fah|Filip|Fil|Fitom|Fit|Flm|Gal|Gen|Hab|Hag|Heb|Hos|Isa|Is|Iza|Iz|Jak|Jao|Jen|Jer|Jery|Jn|Jod|Joe|\
    Jon|Jos|Jo|Kol|Kôl|Kor|Kôr|Lev|Lio|Lk|Mal|Mar|Mat|Mik|Mk|Mpan|Mpit|Mpts|Mt|Nah|Neh|Nom|Ohab|Oha|Oh|\
    Pet|Rm|Rom|Rôm|Rot|Sal|Sam|Tan|Tant|Tb|Tes|Tim|Tit|Zak|Zef";
const NAMES: &str = "Apokalypsy|Apostoly|Baroka|Deoteronomia|Efesiana|Efezianina|Efezy|Eklesiastika|\
    Eksodosy|Ezekiela|Ezra|Fahendrena|Filipiana|Filipo|Fitomaniana|Galatiana|Genesisy|Habakoka|Hebreo|\
    Hosea|Isaia|Izaia|Jakoba|Jaona|Jeremia|Joba|Jodita|Joela|Josoa|Kolosiana|Korintiana|Lioka|Makabeo|\
    Malakia|Marka|Matio|Mika|Mpanjaka|Mpitoriteny|Nahoma|Nehemia|Nomery|Ohabolana|Petera|Piera|Romana|\
    Salamo|Samoela|Siraka|Tantara|Tesaloniana|Timoty|Titosy|Tito|Tobia|Zakaria|Zefania";
const SPACES: &str = r"[ \u{A0}\u{202F}]*";

fn regex(pattern: &str) -> Regex {
    Regex::new(&pattern.replace("_", SPACES)).expect("regex valide")
}

static CITATION: LazyLock<Regex> = LazyLock::new(|| {
    regex(&format!(
        r"\b(?:(?P<number>I{{1,3}}|[123])\.?_)?(?:(?P<short>{ABBREVIATIONS})_\.?|(?P<name>{NAMES}))_(?P<chapter>\d{{1,3}})\b(?P<rest>(?:(?:_[.,:;–—-]_|_\bsy\b_)\d{{1,3}}[a-c]?\b)*)"
    ))
});
static PLACE: LazyLock<Regex> =
    LazyLock::new(|| regex(r"(?P<mark>[.,:;–—-]|sy)_(?P<number>\d{1,3})(?P<half>[a-c]?)"));
static NEXT_BOOK: LazyLock<Regex> =
    LazyLock::new(|| regex(r"^\.?_(?:Jao|Jn|Jo|K[oô]r|Mak|Mpan|Pet|Piera|Sam|Tan|Tes|Tim)"));

static ROMAN_CHAPTER: LazyLock<Regex> =
    LazyLock::new(|| regex(r"\b([ivxl]+|[IVXL]+)\b[.,]?_(?:and\._)?(\d+)"));
static NOTE_RULES: LazyLock<[(Regex, &str); 4]> = LazyLock::new(|| {
    [
        (regex(r"^Izaho (.*\d)"), "Izahao $1"),
        (regex(r"\b(Gr|Heb)\.(\p{L})"), "$1. $2"),
        (regex(r"\b([Ii]zahao) (\d+)[.,]_(\d+)"), "$1 $2:$3"),
        (regex(r"\band\.?_(\d)"), "and. $1"),
    ]
});

struct Place<'a> {
    mark: char,
    number: u32,
    half: &'a str,
}

/// Aucun renvoi ne court sur autant de versets : le nombre est alors celui d’un chapitre.
const LONGEST_RANGE: u32 = 40;

/// Les signes servent autant aux chapitres qu’aux versets ; le premier dit lequel ouvre un verset.
fn opens_chapter(separator: char, place: &Place, chapter: u32, verse: u32) -> bool {
    match (separator, place.mark) {
        (',', ',') | ('.', '.') => false,
        (',', '-') => {
            place.number == chapter + 1
                && (place.number <= verse || place.number > verse + LONGEST_RANGE)
        }
        (',', '.') => place.number <= verse,
        _ => true,
    }
}

fn verses(chapter: u32, places: &[Place]) -> String {
    let separator = places
        .iter()
        .map(|p| p.mark)
        .find(|m| matches!(m, '.' | ',' | ':'));
    let mut out = chapter.to_string();
    let (mut chapter, mut verse) = (chapter, 0);
    let mut after_chapter = places.first().is_some_and(|p| Some(p.mark) == separator);
    for (rank, place) in places.iter().enumerate() {
        let next = places.get(rank + 1).map(|p| p.mark);
        let is_chapter = !after_chapter
            && next
                .is_some_and(|m| Some(m) == separator && opens_chapter(m, place, chapter, verse));
        out += match place.mark {
            _ if after_chapter => ":",
            '-' => "-",
            's' => " sy ",
            ';' => "\u{202F}; ",
            _ if is_chapter => "\u{202F}; ",
            _ => ", ",
        };
        out += &format!("{}{}", place.number, place.half);
        if is_chapter {
            chapter = place.number;
        } else {
            verse = place.number;
        }
        after_chapter = is_chapter;
    }
    out
}

/// « Ef. 1, 3 ; 2 Kor. 5, 5 » : le 2 appartient au livre suivant.
fn own_places<'a>(rest: &'a str, following: &str) -> (Vec<Place<'a>>, usize) {
    let mut found: Vec<Captures> = PLACE.captures_iter(rest).collect();
    let mut end = rest.len();
    if NEXT_BOOK.is_match(following)
        && let Some(last) = found.pop_if(|c| matches!(&c["number"], "1" | "2" | "3"))
    {
        end = last.get(0).expect("capture entière").start();
        end = rest[..end].trim_end().len();
    }
    let places = found
        .iter()
        .map(|c| Place {
            mark: match c["mark"].chars().next().expect("signe") {
                '–' | '—' => '-',
                mark => mark,
            },
            number: c["number"].parse().expect("nombre"),
            half: c.name("half").map_or("", |h| h.as_str()),
        })
        .collect();
    (places, end)
}

fn book(found: &Captures) -> String {
    let number = found.name("number").map_or(String::new(), |n| {
        let arabic = n.as_str().parse::<usize>();
        let roman = arabic.map_or(n.as_str(), |n| BOOK_NUMBERS[n - 1]);
        format!("{roman} ")
    });
    match found.name("short") {
        Some(short) => format!("{number}{}.", short.as_str().replace("asa", "Asa")),
        None => format!("{number}{}", &found["name"]),
    }
}

/// Renvois d’un texte déjà uniforme.
pub fn citations(text: &str) -> impl Iterator<Item = Match<'_>> {
    CITATION.find_iter(text)
}

pub fn uniform(text: &str) -> String {
    let mut out = String::with_capacity(text.len());
    let mut at = 0;
    while let Some(found) = CITATION.captures_at(text, at) {
        let whole = found.get(0).expect("capture entière");
        let rest = found.name("rest").expect("suite");
        let (places, taken) = own_places(rest.as_str(), &text[whole.end()..]);
        let chapter = found["chapter"].parse().expect("nombre");
        out += &text[at..whole.start()];
        if out.ends_with(".(") {
            out.insert(out.len() - 1, ' ');
        }
        out += &format!("{} {}", book(&found), verses(chapter, &places));
        at = rest.start() + taken;
        if !places.is_empty() && text[at..].starts_with(".)") {
            at += 1;
        }
    }
    out + &text[at..]
}

/// Les notes de l’édition de 1889 comptent les chapitres en chiffres romains : « Lev. xxii. 28 ».
pub fn uniform_note(note: &str) -> String {
    let arabic = ROMAN_CHAPTER.replace_all(note, |found: &Captures| {
        let chapter = roman(&found[1]).map_or(found[1].to_owned(), |n| n.to_string());
        format!("{chapter}:{}", &found[2])
    });
    let tidied = NOTE_RULES
        .iter()
        .fold(arabic.into_owned(), |text, (pattern, with)| {
            pattern.replace_all(&text, *with).into_owned()
        });
    uniform(&tidied)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_printed_form_becomes_the_same_citation() {
        for printed in [
            "Asa. 1, 13-14",
            "Asa. 1 : 13-14",
            "Asa. 1. 13-14",
            "Asa 1,13 - 14",
            "Asa.1.13–14",
            "Asa. 1:13-14",
        ] {
            assert_eq!(uniform(printed), "Asa. 1:13-14", "{printed}");
        }
    }

    #[test]
    fn verse_lists_and_chapters_are_told_apart() {
        for (printed, expected) in [
            ("(Isa. 28. 11, 12)", "(Isa. 28:11, 12)"),
            ("(Isa. 65. 1. 2)", "(Isa. 65:1, 2)"),
            ("Dan. 3, 57-88. 56", "Dan. 3:57-88, 56"),
            ("Izaia 26, 1-10, 12", "Izaia 26:1-10, 12"),
            ("Izaia 61,16 - 62,5", "Izaia 61:16-62:5"),
            ("I Jao. 1, 26-2, 4", "I Jao. 1:26-2:4"),
            ("Hab. 3, 2-4, 13-19", "Hab. 3:2-4, 13-19"),
            ("I Kor. 9.24-10.5", "I Kor. 9:24-10:5"),
            ("Asa. 6.8-15,7.55-60", "Asa. 6:8-15\u{202F}; 7:55-60"),
            ("Jn. 11, 26. 6, 35", "Jn. 11:26\u{202F}; 6:35"),
            ("Jn. 11,26 sy 6,35", "Jn. 11:26 sy 6:35"),
            ("Asa 2,23-36 ; 4,10.13", "Asa. 2:23-36\u{202F}; 4:10, 13"),
            ("Iz. 12, 2-3, 4b-6", "Iz. 12:2-3, 4b-6"),
            ("Ef. 3, 14, 19-20", "Ef. 3:14, 19-20"),
        ] {
            assert_eq!(uniform(printed), expected);
        }
    }

    #[test]
    fn books_keep_their_number_and_their_name() {
        for (printed, expected) in [
            ("(2 Sam. 7.14.)", "(II Sam. 7:14)"),
            ("ny voa.(1. Kor. 3, 7)", "ny voa. (I Kor. 3:7)"),
            ("1Jn. 4, 8", "I Jn. 4:8"),
            ("Ef. 1, 3 ; 2 Kor. 5, 5", "Ef. 1:3 ; II Kor. 5:5"),
            ("Joba 5. 13", "Joba 5:13"),
            ("Ohab. 28 : 13", "Ohab. 28:13"),
            ("Sal.46", "Sal. 46"),
            ("Jn16,7", "Jn. 16:7"),
        ] {
            assert_eq!(uniform(printed), expected);
        }
    }

    #[test]
    fn other_numbers_are_left_alone() {
        for text in [
            "Hira 23, 24",
            "Dô dia Ab. 4/4",
            "Izaho dia 3, 4",
            "Asa. 1:13-14",
        ] {
            assert_eq!(uniform(text), text);
        }
    }

    #[test]
    fn notes_count_chapters_in_arabic_numerals() {
        for (printed, expected) in [
            ("izahao Lev. XXII. 28", "izahao Lev. 22:28"),
            ("Izaho Gen.xxii. 18", "Izahao Gen. 22:18"),
            ("izahao 1 Sam.xviii.19", "izahao I Sam. 18:19"),
            ("Izahao i. and. 19", "Izahao 1:19"),
            ("Gr.blasfemia, izahao 9. 3", "Gr. blasfemia, izahao 9:3"),
            ("Izahao xix. 2, 3", "Izahao 19:2, 3"),
            ("Na: Raha Izaho, izay 3", "Na: Raha Izaho, izay 3"),
            (
                "izahao and 18 sy 1 Sam. viii.2",
                "izahao and. 18 sy I Sam. 8:2",
            ),
        ] {
            assert_eq!(uniform_note(printed), expected);
        }
    }
}
