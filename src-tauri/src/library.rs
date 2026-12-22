use fihirana_core::agenda::{self, AgendaDay};
use fihirana_core::annotations::{self, AnnotatedVerse, Annotation};
use fihirana_core::calendar::Date;
use fihirana_core::lectionary::{Direction, Lectionary, SeriesSetting, Sunday, SundayReadings};
use fihirana_core::liturgy::Service;
use fihirana_core::model::{Book, HymnSummary, Hymnal};
use fihirana_core::plan::{self, PlanDraft, PlanSpec};
use fihirana_core::profile::{self, Profile};
use fihirana_core::query::{self, Reply, Scope};
use fihirana_core::quote::{self, Quote, VerseId};
use fihirana_core::related::{self, Pairings};
use fihirana_core::repository::{ContentRepository, RepositoryError, RepositoryResult};
use fihirana_core::shelf::Entry;
use serde::de::DeserializeOwned;

const AGENDA_DAYS: usize = 60;

pub struct Library {
    repository: Box<dyn ContentRepository + Send>,
    profile: Profile,
    lectionary: Lectionary,
    pairings: Pairings,
    liturgy: Vec<Service>,
}

fn document<T: DeserializeOwned>(
    repository: &dyn ContentRepository,
    id: &str,
) -> RepositoryResult<T> {
    let json = repository
        .document(id)?
        .ok_or_else(|| RepositoryError(format!("document absent : {id}")))?;
    serde_json::from_str(&json).map_err(|e| RepositoryError(e.to_string()))
}

impl Library {
    pub fn new(repository: Box<dyn ContentRepository + Send>) -> RepositoryResult<Self> {
        let profiles: Vec<Profile> = document(repository.as_ref(), profile::DOCUMENT)?;
        let profile = profiles
            .into_iter()
            .next()
            .ok_or_else(|| RepositoryError("aucun profil d’église".into()))?;
        let sundays: Vec<Sunday> = document(repository.as_ref(), &profile.lectionary)?;
        let liturgy = document(repository.as_ref(), &profile.liturgy)?;
        Ok(Self {
            pairings: Pairings::new(&sundays, repository.book_index()),
            lectionary: Lectionary::new(sundays),
            liturgy,
            profile,
            repository,
        })
    }

    pub fn profile(&self) -> &Profile {
        &self.profile
    }

    pub fn ask(&self, input: &str, scope: Scope) -> RepositoryResult<Reply> {
        query::reply(self.repository.as_ref(), &self.profile.hymnal, input, scope)
    }

    pub fn related(&self, input: &str) -> RepositoryResult<Vec<Entry>> {
        let hymnal = &self.profile.hymnal;
        related::entries(self.repository.as_ref(), &self.pairings, hymnal, input)
    }

    pub fn quote_verses(&self, selection: &[VerseId]) -> RepositoryResult<Quote> {
        quote::verses(self.repository.as_ref(), selection)
    }

    pub fn quote_hymn(&self, hymnal: &str, number: u32) -> RepositoryResult<String> {
        self.repository
            .hymn(hymnal, number)?
            .map(|hymn| quote::hymn(&hymn))
            .ok_or_else(|| RepositoryError(format!("chant absent : {hymnal} {number}")))
    }

    pub fn annotated(&self, annotations: Vec<Annotation>) -> RepositoryResult<Vec<AnnotatedVerse>> {
        annotations::in_book_order(self.repository.as_ref(), annotations)
    }

    pub fn books(&self) -> Vec<Book> {
        self.repository.books().to_vec()
    }

    pub fn hymnals(&self) -> RepositoryResult<Vec<Hymnal>> {
        self.repository.hymnals()
    }

    pub fn hymn_index(&self, hymnal: &str) -> RepositoryResult<Vec<HymnSummary>> {
        self.repository.hymn_index(hymnal)
    }

    pub fn sunday(
        &self,
        from: Date,
        direction: Direction,
        setting: SeriesSetting,
    ) -> SundayReadings {
        self.lectionary.nearest(from, direction, setting)
    }

    pub fn draft_plan(&self, spec: &PlanSpec) -> RepositoryResult<PlanDraft> {
        plan::draft(self.repository.as_ref(), spec)
    }

    pub fn agenda(&self, from: Date, setting: Option<SeriesSetting>) -> Vec<AgendaDay> {
        agenda::upcoming(&self.lectionary, from, AGENDA_DAYS, setting)
    }

    pub fn liturgy(&self) -> &[Service] {
        &self.liturgy
    }
}
