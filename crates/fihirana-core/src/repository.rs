use crate::model::{Book, Hymn, HymnSummary, Hymnal, Passage, SearchResults};
use crate::plan::ChapterSize;
use crate::reference::{BookIndex, Range};
use std::fmt;

#[derive(Debug)]
pub struct RepositoryError(pub String);

impl fmt::Display for RepositoryError {
    fn fmt(&self, f: &mut fmt::Formatter<'_>) -> fmt::Result {
        f.write_str(&self.0)
    }
}

impl std::error::Error for RepositoryError {}

pub type RepositoryResult<T> = Result<T, RepositoryError>;

pub type HymnNeighbors = (Option<HymnSummary>, Option<HymnSummary>);

pub trait ContentRepository {
    fn books(&self) -> &[Book];
    fn book_index(&self) -> &BookIndex;
    fn hymnals(&self) -> RepositoryResult<Vec<Hymnal>>;
    fn hymn_index(&self, hymnal: &str) -> RepositoryResult<Vec<HymnSummary>>;
    fn hymn(&self, hymnal: &str, number: u32) -> RepositoryResult<Option<Hymn>>;
    fn hymn_neighbors(&self, hymnal: &str, number: u32) -> RepositoryResult<HymnNeighbors>;
    fn chapter_sizes(&self) -> RepositoryResult<Vec<ChapterSize>>;
    fn passage(&self, range: &Range) -> RepositoryResult<Option<Passage>>;
    fn search(&self, query: &str, limit: u32) -> RepositoryResult<SearchResults>;
    fn document(&self, id: &str) -> RepositoryResult<Option<String>>;
}
