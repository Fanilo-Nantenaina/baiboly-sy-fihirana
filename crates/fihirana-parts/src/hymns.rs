//! Chants d’un recueil : un bloc par chant ; ce qui se répète d’un chant à l’autre n’est écrit qu’une fois.

use crate::links::HymnRef;
use fihirana_core::model::{Section, Stanza};
use std::iter::once;

const HYMNAL: char = '\u{1}';
const HYMN: char = '\u{1d}';
const FIELD: char = '\u{1c}';
const STANZA: char = '\u{1e}';
const PIECE: char = '\u{1f}';
const LINE: char = '\n';
const SAME: &str = "=";

#[derive(Clone, Debug, PartialEq)]
pub struct Words {
    pub stanzas: Vec<Stanza>,
    pub refrain: Option<Vec<String>>,
}

#[derive(Clone, Debug, PartialEq)]
pub struct HymnText {
    pub number: u32,
    pub section: Option<Section>,
    pub title: Option<String>,
    pub subtitle: Option<String>,
    pub note: Option<String>,
    pub author: Option<String>,
    /// Absent : le premier vers de ses paroles.
    pub first_line: Option<String>,
    pub refrain_first: bool,
    /// Chant déjà donné par un recueil précédent, dont celui-ci est un autre exemplaire.
    pub copy_of: Option<HymnRef>,
    /// Où l’on trouve les autres exemplaires.
    pub also: Vec<String>,
    /// Absentes : les mêmes que celles de l’original.
    pub words: Option<Words>,
}

pub(crate) fn opening(stanzas: &[Stanza]) -> &str {
    let mut lines = stanzas.iter().flat_map(|stanza| &stanza.lines);
    lines.next().map(String::as_str).unwrap_or_default()
}

fn joined(pieces: &[String], by: char) -> String {
    pieces.join(&by.to_string())
}

fn split(text: &str, by: char) -> Vec<String> {
    let pieces = text.split(by).filter(|_| !text.is_empty());
    pieces.map(str::to_owned).collect()
}

fn write_section(section: Option<&Section>, previous: Option<&Section>) -> String {
    match section {
        None => String::new(),
        same if same == previous => SAME.into(),
        Some(Section { part, title: None }) => part.clone(),
        Some(Section {
            part,
            title: Some(title),
        }) => format!("{part}{PIECE}{title}"),
    }
}

fn read_section(text: &str, previous: Option<&Section>) -> Option<Section> {
    match text {
        "" => None,
        SAME => previous.cloned(),
        _ => Some(match text.split_once(PIECE) {
            Some((part, title)) => Section {
                part: part.into(),
                title: Some(title.into()),
            },
            None => Section {
                part: text.into(),
                title: None,
            },
        }),
    }
}

/// Numéro et reprise du refrain ne s’écrivent que s’ils surprennent.
fn write_stanza(stanza: &Stanza, rank: u32, has_refrain: bool) -> String {
    let expected = stanza.n == rank && stanza.refrain_after == has_refrain;
    let head = match expected {
        true => String::new(),
        false => format!(
            "{}{}",
            stanza.n,
            if stanza.refrain_after { "r" } else { "" }
        ),
    };
    let heading = stanza.heading.iter().map(|h| format!("{PIECE}{h}"));
    let lines = format!("{LINE}{}", joined(&stanza.lines, LINE));
    once(head).chain(heading).chain(once(lines)).collect()
}

fn read_stanza(text: &str, rank: u32, has_refrain: bool) -> Stanza {
    let (head, lines) = text.split_once(LINE).unwrap_or((text, ""));
    let (head, heading) = match head.split_once(PIECE) {
        Some((head, heading)) => (head, Some(heading.to_owned())),
        None => (head, None),
    };
    let refrain_after = if head.is_empty() {
        has_refrain
    } else {
        head.ends_with('r')
    };
    Stanza {
        n: head.trim_end_matches('r').parse().unwrap_or(rank),
        heading,
        lines: lines.split(LINE).map(str::to_owned).collect(),
        refrain_after,
    }
}

fn write_words(words: Option<&Words>) -> [String; 2] {
    let Some(Words { stanzas, refrain }) = words else {
        return [String::new(), String::new()];
    };
    let written = stanzas.iter().zip(1..);
    let written = written.map(|(s, rank)| write_stanza(s, rank, refrain.is_some()));
    let written: Vec<String> = written.collect();
    let refrain = refrain.as_ref().map(|lines| joined(lines, LINE));
    [refrain.unwrap_or_default(), joined(&written, STANZA)]
}

fn read_words(refrain: &str, stanzas: &str) -> Words {
    let refrain = Some(split(refrain, LINE)).filter(|lines| !lines.is_empty());
    let stanzas = stanzas
        .split(STANZA)
        .zip(1..)
        .filter(|(s, _)| !s.is_empty());
    let stanzas = stanzas.map(|(s, rank)| read_stanza(s, rank, refrain.is_some()));
    Words {
        stanzas: stanzas.collect(),
        refrain,
    }
}

fn read_original(text: &str) -> Option<HymnRef> {
    let (hymnal, number) = text.split_once(PIECE)?;
    Some((hymnal.into(), number.parse().ok()?))
}

fn write_hymn(hymn: &HymnText, previous: Option<&HymnText>) -> String {
    let follows = previous.is_some_and(|p| p.number + 1 == hymn.number);
    let original = hymn.copy_of.iter().map(|(id, n)| format!("{id}{PIECE}{n}"));
    let [refrain, stanzas] = write_words(hymn.words.as_ref());
    let text = |field: &Option<String>| field.clone().unwrap_or_default();
    let fields = [
        match follows {
            true => String::new(),
            false => hymn.number.to_string(),
        },
        write_section(
            hymn.section.as_ref(),
            previous.and_then(|p| p.section.as_ref()),
        ),
        text(&hymn.title),
        text(&hymn.subtitle),
        text(&hymn.note),
        text(&hymn.author),
        text(&hymn.first_line),
        match hymn.refrain_first {
            true => SAME.into(),
            false => String::new(),
        },
        original.collect(),
        joined(&hymn.also, PIECE),
        refrain,
        stanzas,
    ];
    joined(&fields, FIELD)
}

fn read_hymn(text: &str, previous: Option<&HymnText>) -> Option<HymnText> {
    let mut fields = text.split(FIELD);
    let mut field = || fields.next();
    let number = match field()? {
        "" => previous?.number + 1,
        number => number.parse().ok()?,
    };
    let section = read_section(field()?, previous.and_then(|p| p.section.as_ref()));
    let mut text = || Some(field()?.to_owned()).map(|t| Some(t).filter(|t| !t.is_empty()));
    let (title, subtitle) = (text()?, text()?);
    let (note, author, first_line) = (text()?, text()?, text()?);
    let refrain_first = !field()?.is_empty();
    let copy_of = read_original(field()?);
    let also = split(field()?, PIECE);
    let (refrain, stanzas) = (field()?, field()?);
    let own = copy_of.is_none() || !stanzas.is_empty();
    Some(HymnText {
        number,
        section,
        title,
        subtitle,
        note,
        author,
        first_line,
        refrain_first,
        copy_of,
        also,
        words: own.then(|| read_words(refrain, stanzas)),
    })
}

pub fn write(slices: &[(&str, &[HymnText])]) -> String {
    let slices = slices.iter().map(|(hymnal, hymns)| {
        let previous = once(None).chain(hymns.iter().map(Some));
        let written = hymns.iter().zip(previous).map(|(h, p)| write_hymn(h, p));
        let written: Vec<String> = once((*hymnal).to_owned()).chain(written).collect();
        joined(&written, HYMN)
    });
    joined(&slices.collect::<Vec<_>>(), HYMNAL)
}

pub fn read(text: &str) -> Vec<(String, Vec<HymnText>)> {
    text.split(HYMNAL)
        .map(|slice| {
            let mut blocks = slice.split(HYMN);
            let hymnal = blocks.next().unwrap_or_default().to_owned();
            let mut hymns: Vec<HymnText> = Vec::new();
            for block in blocks {
                hymns.extend(read_hymn(block, hymns.last()));
            }
            (hymnal, hymns)
        })
        .collect()
}

#[cfg(test)]
#[path = "hymns_tests.rs"]
mod tests;
