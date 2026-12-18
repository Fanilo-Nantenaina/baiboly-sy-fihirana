use crate::model::Book;
use crate::text::fold;

#[derive(Debug, Clone, PartialEq)]
pub struct Range {
    pub book: String,
    pub from: (u32, Option<u32>),
    pub to: (u32, Option<u32>),
}

pub struct BookIndex {
    keys: Vec<(String, String)>,
}

fn key(name: &str) -> String {
    let trimmed = name.trim();
    let roman = [("III ", "3 "), ("II ", "2 "), ("I ", "1 ")]
        .iter()
        .find_map(|(r, n)| trimmed.strip_prefix(r).map(|rest| format!("{n}{rest}")))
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
        Self { keys }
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
        out.push(Range {
            book: book.to_owned(),
            from,
            to,
        });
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
        out.extend(parse_location(&book, loc)?);
    }
    (!out.is_empty()).then_some(out)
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
            chapters: 50,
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
    fn rejects_unknown_or_ambiguous() {
        assert!(parse("fitiavana", &index()).is_none());
        assert!(parse("F 3", &index()).is_none());
        assert_eq!(parse("1 Jao 1:9", &index()).unwrap()[0].book, "1JN");
    }
}
