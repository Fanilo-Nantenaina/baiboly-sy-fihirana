//! Un livre par bloc, un verset par ligne ; les retours à la ligne sont dans le texte même.

use fihirana_core::model::{BreakKind, LineBreak, Verse};

const BOOK: char = '\u{1d}';
const CHAPTER: char = '\u{1e}';
const VERSE: char = '\n';
const HEADING: char = '\u{1f}';
const NOTE: char = '\u{1c}';

pub type Chapters = Vec<Vec<Verse>>;

fn mark(kind: BreakKind) -> char {
    match kind {
        BreakKind::Line => '\u{1}',
        BreakKind::Paragraph => '\u{2}',
        BreakKind::Stanza => '\u{3}',
    }
}

fn kind(mark: char) -> Option<BreakKind> {
    match mark {
        '\u{1}' => Some(BreakKind::Line),
        '\u{2}' => Some(BreakKind::Paragraph),
        '\u{3}' => Some(BreakKind::Stanza),
        _ => None,
    }
}

fn write_verse(out: &mut String, verse: &Verse) {
    if let Some(heading) = &verse.heading {
        out.push_str(heading);
        out.push(HEADING);
    }
    let mut breaks = verse.breaks.iter().peekable();
    for (at, c) in verse.text.chars().enumerate() {
        while let Some(found) = breaks.next_if(|b| b.at as usize == at) {
            out.push(mark(found.kind));
        }
        out.push(c);
    }
    for note in &verse.notes {
        out.push(NOTE);
        out.push_str(note);
    }
}

pub fn write(books: &[(&str, &Chapters)]) -> String {
    let mut out = String::new();
    for (rank, (id, chapters)) in books.iter().enumerate() {
        if rank > 0 {
            out.push(BOOK);
        }
        out.push_str(id);
        for chapter in *chapters {
            out.push(CHAPTER);
            for (rank, verse) in chapter.iter().enumerate() {
                if rank > 0 {
                    out.push(VERSE);
                }
                write_verse(&mut out, verse);
            }
        }
    }
    out
}

fn read_verse(n: u32, line: &str) -> Verse {
    let (heading, line) = match line.split_once(HEADING) {
        Some((heading, rest)) => (Some(heading.to_owned()), rest),
        None => (None, line),
    };
    let mut pieces = line.split(NOTE);
    let marked = pieces.next().unwrap_or_default();
    let mut text = String::with_capacity(marked.len());
    let mut breaks = Vec::new();
    let mut at = 0;
    for c in marked.chars() {
        match kind(c) {
            Some(kind) => breaks.push(LineBreak { at, kind }),
            None => {
                text.push(c);
                at += 1;
            }
        }
    }
    Verse {
        n,
        text,
        heading,
        notes: pieces.map(str::to_owned).collect(),
        breaks,
    }
}

pub fn read(text: &str) -> Vec<(String, Chapters)> {
    text.split(BOOK)
        .map(|book| {
            let mut chapters = book.split(CHAPTER);
            let id = chapters.next().unwrap_or_default().to_owned();
            let verses = |chapter: &str| {
                let lines = chapter.split(VERSE).zip(1..);
                lines.map(|(line, n)| read_verse(n, line)).collect()
            };
            (id, chapters.map(verses).collect())
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_book_comes_back_with_its_layout() {
        let plain = |n, text: &str| Verse {
            n,
            text: text.into(),
            heading: None,
            notes: vec![],
            breaks: vec![],
        };
        let rich = Verse {
            heading: Some("Ny famoronana".into()),
            notes: vec!["na: rivotra".into(), "Heb. ruah".into()],
            breaks: vec![
                LineBreak {
                    at: 0,
                    kind: BreakKind::Paragraph,
                },
                LineBreak {
                    at: 4,
                    kind: BreakKind::Line,
                },
            ],
            ..plain(1, "Tèny voalohany")
        };
        let genesis = vec![vec![rich, plain(2, "Ary")], vec![plain(1, "Dia")]];
        let exodus = vec![vec![plain(1, "Ireto")]];
        let written = write(&[("GEN", &genesis), ("EXO", &exodus)]);
        assert_eq!(
            read(&written),
            [("GEN".into(), genesis), ("EXO".into(), exodus)]
        );
    }
}
