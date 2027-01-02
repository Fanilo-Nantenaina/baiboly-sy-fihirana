use crate::calendar::Date;
use crate::failure::Failure;
use crate::model::{Book, HitGroup, Hymn, HymnSummary, Hymnal, Kind, Page, Passage};
use crate::naming::Name;
use crate::plan::ChapterSize;
use crate::prayers::PrayerGroup;
use crate::reference::{BookIndex, Range};

pub type RepositoryResult<T> = Result<T, Failure>;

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
    /// Le passage existe ; répond sans le lire là où c’est possible.
    fn holds(&self, range: &Range) -> bool {
        matches!(self.passage(range), Ok(Some(_)))
    }
    /// Ce que l’écran montre de ces mots, dans l’ordre des livres.
    fn hits(&self, query: &str, kind: Kind, page: Page) -> RepositoryResult<HitGroup>;
    /// Vide si l’Église n’a pas de livre de prières.
    fn prayers(&self, church: &str) -> RepositoryResult<Vec<PrayerGroup>>;
    fn document(&self, id: &str) -> RepositoryResult<Option<String>>;
}

pub trait SourceChoice {
    /// Recueils et Église à proposer, et le nom qu’elle dit ; les autres restent lisibles.
    fn show_only(&mut self, sources: &[String], name: Name) -> RepositoryResult<()>;
}

/// Document lu en ligne, et le jour où il l’a été.
#[derive(Clone, Debug, PartialEq)]
pub struct Update {
    pub json: String,
    pub checked: Date,
}

pub trait UpdateRepository {
    fn update(&self, id: &str) -> RepositoryResult<Option<Update>>;
    fn save_update(&self, id: &str, update: &Update) -> RepositoryResult<()>;
}
