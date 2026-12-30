use crate::model::Book;
use crate::repository::ContentRepository;
use crate::text::fold;
use std::ops::RangeInclusive;

pub const BOOK_NUMBERS: [&str; 3] = ["I", "II", "III"];

/// Chapitre et verset.
pub type VersePlace = (u32, u32);

#[derive(Debug, Clone, PartialEq)]
pub struct Range {
    pub book: String,
    pub from: (u32, Option<u32>),
    pub to: (u32, Option<u32>),
}

impl Range {
    pub fn chapter(book: &str, chapter: u32) -> Self {
        Self {
            book: book.to_owned(),
            from: (chapter, None),
            to: (chapter, None),
        }
    }

    pub fn whole_chapter(&self) -> Option<u32> {
        match (self.from, self.to) {
            ((a, None), (b, None)) if a == b => Some(a),
            _ => None,
        }
    }

    pub fn first_verse(&self) -> Self {
        let (chapter, verse) = self.from;
        let at = (chapter, Some(verse.unwrap_or(1)));
        Self {
            book: self.book.clone(),
            from: at,
            to: at,
        }
    }

    /// Du premier au dernier verset demandés ; un chapitre entier va aussi loin qu’il peut.
    pub fn bounds(&self) -> RangeInclusive<VersePlace> {
        let place = |(chapter, verse): (u32, Option<u32>), open| (chapter, verse.unwrap_or(open));
        place(self.from, 0)..=place(self.to, u32::MAX)
    }

    pub fn overlaps(&self, other: &Range) -> bool {
        let (own, theirs) = (self.bounds(), other.bounds());
        self.book == other.book && own.start() <= theirs.end() && theirs.start() <= own.end()
    }

    /// La même plage, ramenée aux versets qui existent.
    pub fn within(&self, first: VersePlace, last: VersePlace) -> Self {
        let edge =
            |(_, asked): (u32, Option<u32>), (chapter, verse)| (chapter, asked.map(|_| verse));
        Self {
            book: self.book.clone(),
            from: edge(self.from, first),
            to: edge(self.to, last),
        }
    }

    fn ends(&self) -> [Self; 2] {
        [self.from, self.to].map(|end| Self {
            book: self.book.clone(),
            from: end,
            to: end,
        })
    }

    pub fn label(&self, name: &str) -> String {
        match (self.from, self.to) {
            ((c, None), (c2, None)) if c == c2 => format!("{name} {c}"),
            ((c, None), (c2, None)) => format!("{name} {c}-{c2}"),
            ((c, Some(v)), (c2, Some(v2))) if c == c2 && v == v2 => format!("{name} {c}:{v}"),
            ((c, Some(v)), (c2, Some(v2))) if c == c2 => format!("{name} {c}:{v}-{v2}"),
            ((c, v), (c2, v2)) => format!(
                "{name} {c}:{}-{c2}:{}",
                v.unwrap_or(1),
                v2.map_or("…".into(), |v| v.to_string())
            ),
        }
    }
}

pub struct BookIndex {
    keys: Vec<(String, String)>,
    single_chapter: Vec<String>,
}

fn key(name: &str) -> String {
    let trimmed = name.trim();
    let roman = trimmed
        .split_once(' ')
        .and_then(|(number, rest)| {
            let n = BOOK_NUMBERS
                .iter()
                .position(|r| r.eq_ignore_ascii_case(number))?;
            Some(format!("{} {rest}", n + 1))
        })
        .unwrap_or_else(|| trimmed.to_owned());
    fold(&roman).replace(' ', "")
}

impl BookIndex {
    pub fn new(books: &[Book]) -> Self {
        let mut keys = Vec::new();
        for b in books {
            for name in [&b.name, &b.abbrev, &b.title].into_iter().chain(&b.aliases) {
                keys.push((key(name), b.id.clone()));
            }
        }
        let single_chapter = books
            .iter()
            .filter(|b| b.chapters == 1)
            .map(|b| b.id.clone())
            .collect();
        Self {
            keys,
            single_chapter,
        }
    }

    pub fn resolve(&self, name: &str) -> Option<String> {
        let k = key(name);
        if k.is_empty() {
            return None;
        }
        if let Some((_, id)) = self.keys.iter().find(|(key, _)| *key == k) {
            return Some(id.clone());
        }
        let mut found = self
            .keys
            .iter()
            .filter(|(key, _)| key.starts_with(&k))
            .map(|(_, id)| id);
        let first = found.next()?;
        found.all(|id| id == first).then(|| first.clone())
    }
}

fn split_book(segment: &str) -> (&str, &str) {
    let s = segment.trim();
    let skip = s
        .char_indices()
        .take_while(|(_, c)| c.is_ascii_digit() || *c == ' ')
        .last()
        .map_or(0, |(i, c)| i + c.len_utf8());
    let skip = if s[skip..].starts_with(|c: char| c.is_alphabetic()) {
        skip
    } else {
        0
    };
    match s[skip..].find(|c: char| c.is_ascii_digit()) {
        Some(i) => (s[..skip + i].trim(), s[skip + i..].trim()),
        None => (s, ""),
    }
}

fn number(s: &str) -> Option<u32> {
    s.trim().parse().ok()
}

fn point(s: &str, chapter: Option<u32>) -> Option<(u32, Option<u32>)> {
    match s.split_once([':', '.']) {
        Some((c, v)) => Some((number(c)?, Some(number(v)?))),
        None => match chapter {
            Some(c) => Some((c, Some(number(s)?))),
            None => Some((number(s)?, None)),
        },
    }
}

fn parse_location(book: &str, loc: &str) -> Option<Vec<Range>> {
    let mut out = Vec::new();
    let mut chapter: Option<u32> = None;
    for part in loc.split(',').map(str::trim).filter(|p| !p.is_empty()) {
        let (a, b) = part
            .split_once(['-', '–'])
            .map_or((part, None), |(a, b)| (a, Some(b)));
        let from = point(a, chapter)?;
        let to = match b {
            Some(b) if b.contains([':', '.']) => point(b, None)?,
            Some(b) => match from.1 {
                Some(_) => (from.0, Some(number(b)?)),
                None => (number(b)?, None),
            },
            None => from,
        };
        chapter = from.1.map(|_| to.0);
        let range = Range {
            book: book.to_owned(),
            from,
            to,
        };
        if range.bounds().is_empty() {
            return None;
        }
        out.push(range);
    }
    (!out.is_empty()).then_some(out)
}

pub fn parse(input: &str, index: &BookIndex) -> Option<Vec<Range>> {
    let mut out: Vec<Range> = Vec::new();
    for segment in input.split(';').map(str::trim).filter(|s| !s.is_empty()) {
        let (name, loc) = split_book(segment);
        let book = if name.is_empty() {
            out.last()?.book.clone()
        } else {
            index.resolve(name)?
        };
        if loc.is_empty() {
            return None;
        }
        let verses_only =
            index.single_chapter.contains(&book) && !loc.contains([':', '.']) && loc.trim() != "1";
        let ranges = if verses_only {
            parse_location(&book, &format!("1:{loc}"))
        } else {
            parse_location(&book, loc)
        };
        out.extend(ranges?);
    }
    (!out.is_empty()).then_some(out)
}

/// Chaque passage de la référence commence et finit dans cette Baiboly.
pub fn stands(store: &dyn ContentRepository, reference: &str) -> bool {
    let ranges = parse(reference, store.book_index()).unwrap_or_default();
    let ends = ranges.iter().flat_map(Range::ends);
    !ranges.is_empty() && ends.into_iter().all(|end| store.holds(&end))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn book(id: &str, name: &str, abbrev: &str, aliases: &[&str]) -> Book {
        Book {
            id: id.into(),
            order: 0,
            testament: "NT".into(),
            name: name.into(),
            title: name.into(),
            abbrev: abbrev.into(),
            aliases: aliases.iter().map(|s| s.to_string()).collect(),
            chapters: if id == "PHM" { 1 } else { 50 },
        }
    }

    fn index() -> BookIndex {
        BookIndex::new(&[
            book("JHN", "Jaona", "Jao", &["Joany"]),
            book("1JN", "1 Jaona", "1 Jao", &[]),
            book("1CO", "1 Korintiana", "1 Kor", &[]),
            book("PSA", "Salamo", "Sal", &[]),
            book("PHP", "Filipiana", "Fil", &[]),
            book("PHM", "Filemona", "Flm", &[]),
        ])
    }

    fn r(book: &str, from: (u32, Option<u32>), to: (u32, Option<u32>)) -> Range {
        Range {
            book: book.into(),
            from,
            to,
        }
    }

    #[test]
    fn several_passages() {
        let got = parse("Jao 3:16-21; Sal 23; 1 Kor 13:4-7", &index()).unwrap();
        assert_eq!(
            got,
            vec![
                r("JHN", (3, Some(16)), (3, Some(21))),
                r("PSA", (23, None), (23, None)),
                r("1CO", (13, Some(4)), (13, Some(7))),
            ]
        );
    }

    #[test]
    fn book_notation_with_dots_and_roman_numbers() {
        let got = parse("I Kor. 9.24-10.5", &index()).unwrap();
        assert_eq!(got, vec![r("1CO", (9, Some(24)), (10, Some(5)))]);
        assert_eq!(parse("Filip. 4.4-7", &index()).unwrap()[0].book, "PHP");
    }

    #[test]
    fn comma_lists_and_inherited_book() {
        let got = parse("Jao 3:16, 18-20; 4:2", &index()).unwrap();
        assert_eq!(
            got,
            vec![
                r("JHN", (3, Some(16)), (3, Some(16))),
                r("JHN", (3, Some(18)), (3, Some(20))),
                r("JHN", (4, Some(2)), (4, Some(2))),
            ]
        );
    }

    #[test]
    fn single_chapter_books_take_verses_directly() {
        let got = parse("Filem. 5-8", &index()).unwrap();
        assert_eq!(got, vec![r("PHM", (1, Some(5)), (1, Some(8)))]);
        assert_eq!(parse("Filem. 1", &index()).unwrap()[0].from, (1, None));
    }

    #[test]
    fn labels_can_be_parsed_again() {
        let index = index();
        for input in ["Jaona 3:16-21", "Salamo 23", "1 Korintiana 9:24-10:5"] {
            let range = &parse(input, &index).unwrap()[0];
            let name = input.rsplit_once(' ').unwrap().0;
            assert_eq!(range.label(name), input);
        }
    }

    #[test]
    fn a_range_goes_forward_and_keeps_to_its_chapters() {
        assert!(parse("Jao 13:17-2", &index()).is_none());
        assert!(parse("Jao 3-2", &index()).is_none());
        let far = &parse("Jao 3:1001", &index()).unwrap()[0];
        assert!(!far.overlaps(&Range::chapter("JHN", 4)));
        let huge = &parse("Jao 4294968", &index()).unwrap()[0];
        assert!(!huge.overlaps(&Range::chapter("JHN", 1)));
    }

    #[test]
    fn a_range_is_named_after_the_verses_found() {
        let named = |input, first, last| {
            let range = &parse(input, &index()).unwrap()[0];
            range.within(first, last).label("Jaona")
        };
        assert_eq!(named("Jao 3:16-99", (3, 16), (3, 36)), "Jaona 3:16-36");
        assert_eq!(named("Jao 20-25", (20, 1), (21, 25)), "Jaona 20-21");
        assert_eq!(named("Jao 20", (20, 1), (20, 31)), "Jaona 20");
    }

    #[test]
    fn rejects_unknown_or_ambiguous() {
        assert!(parse("fitiavana", &index()).is_none());
        assert!(parse("F 3", &index()).is_none());
        assert_eq!(parse("1 Jao 1:9", &index()).unwrap()[0].book, "1JN");
    }
}
