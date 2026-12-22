use crate::quote::VerseId;
use crate::reference::Range;
use crate::repository::{ContentRepository, RepositoryResult};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq, Eq)]
#[serde(rename_all = "snake_case")]
pub enum MarkColor {
    Yellow,
    Green,
    Blue,
    Pink,
    Violet,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Annotation {
    pub book: String,
    pub chapter: u32,
    pub n: u32,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub color: Option<MarkColor>,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub note: Option<String>,
    /// Secondes depuis l’époque Unix.
    pub updated: i64,
}

/// Annotation avec de quoi l’afficher hors de son chapitre ; `label` rouvre le verset.
#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct AnnotatedVerse {
    #[serde(flatten)]
    pub annotation: Annotation,
    pub book_name: String,
    pub label: String,
    pub text: String,
}

pub trait AnnotationRepository {
    fn annotations(&self) -> RepositoryResult<Vec<Annotation>>;
    fn set_color(&self, verses: &[VerseId], color: Option<MarkColor>) -> RepositoryResult<()>;
    /// Une note vide efface la note.
    fn set_note(&self, verse: &VerseId, note: &str) -> RepositoryResult<()>;
}

pub fn in_book_order(
    store: &dyn ContentRepository,
    annotations: Vec<Annotation>,
) -> RepositoryResult<Vec<AnnotatedVerse>> {
    let mut placed: Vec<(usize, Annotation)> = annotations
        .into_iter()
        .filter_map(|a| Some((store.books().iter().position(|b| b.id == a.book)?, a)))
        .collect();
    placed.sort_by_key(|(book, a)| (*book, a.chapter, a.n));
    let mut verses = Vec::new();
    for group in placed.chunk_by(|(b, x), (c, y)| (b, x.chapter) == (c, y.chapter)) {
        let (book, Annotation { chapter, .. }) = &group[0];
        let book = &store.books()[*book];
        let Some(passage) = store.passage(&Range::chapter(&book.id, *chapter))? else {
            continue;
        };
        for (_, annotation) in group {
            let Some(found) = passage.verses.iter().find(|v| v.verse.n == annotation.n) else {
                continue;
            };
            verses.push(AnnotatedVerse {
                book_name: book.name.clone(),
                label: format!("{} {chapter}:{}", book.name, annotation.n),
                text: found.verse.text.clone(),
                annotation: annotation.clone(),
            });
        }
    }
    Ok(verses)
}
