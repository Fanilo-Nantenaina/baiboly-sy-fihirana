use fihirana_core::calendar::Date;
use fihirana_core::lectionary::{Lectionary, SeriesSetting, Sunday, SundayReadings};
use fihirana_core::liturgy::Service;
use fihirana_core::model::{Answer, Book, Hymn, HymnSummary, Passage};
use fihirana_core::query;
use fihirana_core::reference::Range;
use fihirana_core::repository::{ContentRepository, RepositoryError, RepositoryResult};
use serde::de::DeserializeOwned;

pub struct Library {
    repository: Box<dyn ContentRepository + Send>,
    lectionary: Lectionary,
    liturgy: Vec<Service>,
}

fn document<T: DeserializeOwned + Default>(
    repository: &dyn ContentRepository,
    id: &str,
) -> RepositoryResult<T> {
    match repository.document(id)? {
        Some(json) => serde_json::from_str(&json).map_err(|e| RepositoryError(e.to_string())),
        None => Ok(T::default()),
    }
}

impl Library {
    pub fn new(repository: Box<dyn ContentRepository + Send>) -> RepositoryResult<Self> {
        let sundays: Vec<Sunday> = document(repository.as_ref(), "perikopa/flm")?;
        let liturgy = document(repository.as_ref(), "litorjia/flm")?;
        Ok(Self {
            lectionary: Lectionary::new(sundays),
            liturgy,
            repository,
        })
    }

    pub fn ask(&self, input: &str) -> RepositoryResult<Answer> {
        query::answer(self.repository.as_ref(), input)
    }

    pub fn books(&self) -> Vec<Book> {
        self.repository.books().to_vec()
    }

    pub fn chapter(&self, book: &str, chapter: u32) -> RepositoryResult<Option<Passage>> {
        self.repository.passage(&Range {
            book: book.to_owned(),
            from: (chapter, None),
            to: (chapter, None),
        })
    }

    pub fn hymnals(&self) -> RepositoryResult<Vec<(String, String)>> {
        self.repository.hymnals()
    }

    pub fn hymn_index(&self, hymnal: &str) -> RepositoryResult<Vec<HymnSummary>> {
        self.repository.hymn_index(hymnal)
    }

    pub fn hymn(&self, hymnal: &str, number: u32) -> RepositoryResult<Option<Hymn>> {
        self.repository.hymn(hymnal, number)
    }

    pub fn sunday(&self, from: Date, setting: SeriesSetting) -> SundayReadings {
        self.lectionary.next(from, setting)
    }

    pub fn liturgy(&self) -> &[Service] {
        &self.liturgy
    }
}
