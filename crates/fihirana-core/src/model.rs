use crate::board::Board;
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

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Stanza {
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
    pub section: Option<Section>,
    pub title: Option<String>,
    pub subtitle: Option<String>,
    pub note: Option<String>,
    pub first_line: String,
    pub stanzas: Vec<Stanza>,
    pub refrain: Option<Vec<String>>,
}

impl Hymn {
    pub fn label(&self) -> String {
        format!("{} {}", self.hymnal_name, self.number)
    }

    pub fn entry(&self) -> Entry {
        Entry {
            query: format!("{} {}", self.hymnal, self.number),
            label: self.label(),
            detail: Some(self.first_line.clone()),
        }
    }
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct HymnSummary {
    pub number: u32,
    pub first_line: String,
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
}

#[derive(Serialize, Clone, Default, Debug, PartialEq)]
pub struct HitGroup {
    pub total: u32,
    pub hits: Vec<Hit>,
}

#[derive(Serialize, Clone, Default, Debug, PartialEq)]
pub struct SearchResults {
    pub hymns: HitGroup,
    pub verses: HitGroup,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
#[serde(tag = "type", content = "value", rename_all = "snake_case")]
pub enum Answer {
    Nothing,
    Hymn(Hymn),
    Passages(Vec<Passage>),
    Board(Board),
    Search(SearchResults),
}
