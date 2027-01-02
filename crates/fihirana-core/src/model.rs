use crate::board::Board;
use crate::prayers::ReadPrayer;
use crate::reference::Range;
use crate::shelf::Entry;
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Book {
    pub id: String,
    pub order: u32,
    pub testament: String,
    pub name: String,
    pub title: String,
    pub abbrev: String,
    pub aliases: Vec<String>,
    pub chapters: u32,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Hymnal {
    pub id: String,
    pub name: String,
    pub abbrev: String,
    /// Livre où un chant se cherche par sa page : « 123 », puis « 123b » pour le suivant.
    #[serde(default)]
    pub paged: bool,
}

const PAGE_ROOM: u32 = 100;

impl Hymnal {
    pub fn on_page(page: u32, rank: u32) -> u32 {
        page * PAGE_ROOM + rank
    }

    /// Ce que l’on lit dans le livre pour ce chant.
    pub fn mark(&self, number: u32) -> String {
        if !self.paged {
            return number.to_string();
        }
        let letter = char::from(b'a' + (number % PAGE_ROOM).min(25) as u8);
        let page = number / PAGE_ROOM;
        match letter {
            'a' => page.to_string(),
            _ => format!("{page}{letter}"),
        }
    }

    pub fn number(&self, mark: &str) -> Option<u32> {
        if !self.paged {
            return mark.parse().ok();
        }
        let page = mark.trim_end_matches(|c: char| c.is_ascii_alphabetic());
        let rank = match &mark.as_bytes()[page.len()..] {
            [] => 0,
            [letter] => u32::from(letter.to_ascii_lowercase() - b'a'),
            _ => return None,
        };
        let page = page
            .parse()
            .ok()
            .filter(|page| *page < u32::MAX / PAGE_ROOM)?;
        Some(Self::on_page(page, rank))
    }
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum BreakKind {
    Paragraph,
    Line,
    Stanza,
}

/// Retour à la ligne avant le caractère `at` du verset.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct LineBreak {
    pub at: u32,
    pub kind: BreakKind,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Verse {
    pub n: u32,
    pub text: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub heading: Option<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub notes: Vec<String>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub breaks: Vec<LineBreak>,
}

impl Verse {
    /// Le verset à partir de son caractère `start`.
    pub fn starting_at(&self, start: u32) -> Self {
        let breaks = self.breaks.iter().filter(|b| b.at >= start);
        Self {
            text: self.text.chars().skip(start as usize).collect(),
            breaks: breaks
                .map(|b| LineBreak {
                    at: b.at - start,
                    kind: b.kind,
                })
                .collect(),
            ..self.clone()
        }
    }
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Stanza {
    /// Zéro : le livre ne la numérote pas.
    pub n: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub heading: Option<String>,
    pub lines: Vec<String>,
    pub refrain_after: bool,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Section {
    pub part: String,
    pub title: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Hymn {
    pub hymnal: String,
    pub hymnal_name: String,
    pub number: u32,
    pub mark: String,
    pub section: Option<Section>,
    pub title: Option<String>,
    pub subtitle: Option<String>,
    pub note: Option<String>,
    pub first_line: String,
    pub stanzas: Vec<Stanza>,
    pub refrain: Option<Vec<String>>,
    /// Le refrain se chante avant la première strophe.
    #[serde(default)]
    pub refrain_first: bool,
}

impl Hymn {
    pub fn label(&self) -> String {
        format!("{} {}", self.hymnal_name, self.mark)
    }

    pub fn entry(&self) -> Entry {
        Entry {
            query: format!("{} {}", self.hymnal, self.mark),
            label: self.label(),
            detail: Some(self.first_line.clone()),
        }
    }
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct HymnSummary {
    pub number: u32,
    pub mark: String,
    pub first_line: String,
    /// À défaut d’auteur, ce que le livre en dit : « Hira anglikana ».
    pub author: Option<String>,
    pub section: Option<Section>,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Passage {
    pub book: String,
    pub book_name: String,
    pub label: String,
    pub chapter: u32,
    pub verses: Vec<PassageVerse>,
}

impl Passage {
    /// Ce que l’on a trouvé de la plage demandée ; rien si aucun verset n’y tombe.
    pub fn found(book: &Book, range: &Range, verses: Vec<PassageVerse>) -> Option<Self> {
        let place = |verse: &PassageVerse| (verse.chapter, verse.verse.n);
        let (first, last) = (place(verses.first()?), place(verses.last()?));
        Some(Self {
            book: book.id.clone(),
            book_name: book.name.clone(),
            label: range.within(first, last).label(&book.name),
            chapter: first.0,
            verses,
        })
    }

    pub fn entry(&self) -> Entry {
        Entry {
            query: self.label.clone(),
            label: self.label.clone(),
            detail: self.verses.first().map(|v| v.verse.text.clone()),
        }
    }
}

/// Renvoi cliquable dans le texte du verset, ou dans sa note de rang `note`.
#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Link {
    #[serde(skip_serializing_if = "Option::is_none")]
    pub note: Option<u32>,
    pub at: u32,
    pub len: u32,
    pub query: String,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct PassageVerse {
    pub chapter: u32,
    #[serde(flatten)]
    pub verse: Verse,
    #[serde(skip_serializing_if = "Vec::is_empty")]
    pub links: Vec<Link>,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Hit {
    pub target: String,
    pub label: String,
    pub snippet: String,
    /// Chant où les mots sont dans le titre ou le premier vers : il passe avant les autres.
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub opening: bool,
}

#[derive(Serialize, Clone, Default, Debug, PartialEq)]
pub struct HitGroup {
    pub total: u32,
    pub hits: Vec<Hit>,
}

/// Ce que l’on cherche, chacun dans sa liste.
#[derive(Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Kind {
    Hymns,
    Prayers,
    Verses,
}

/// Une partie d’une liste de résultats.
#[derive(Clone, Copy, Debug, PartialEq)]
pub struct Page {
    pub from: u32,
    pub limit: u32,
}

#[derive(Serialize, Clone, Default, Debug, PartialEq)]
pub struct SearchResults {
    pub hymns: HitGroup,
    pub prayers: HitGroup,
    pub verses: HitGroup,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
#[serde(tag = "type", content = "value", rename_all = "snake_case")]
pub enum Answer {
    Nothing,
    Hymn(Box<Hymn>),
    Passages(Vec<Passage>),
    Prayer(Box<ReadPrayer>),
    Board(Board),
    Search(SearchResults),
}
