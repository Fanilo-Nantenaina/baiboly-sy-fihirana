use crate::church::Church;
use crate::document;
use crate::published::{self, Freshness};
use fihirana_core::agenda::{self, AgendaDay};
use fihirana_core::annotations::{self, AnnotatedVerse, Annotation};
use fihirana_core::calendar::{Celebration, Date};
use fihirana_core::echoes::EchoRepository;
use fihirana_core::lectionary::{DatedDay, DayReadings, Direction, SeriesSetting};
use fihirana_core::liturgy::Service;
use fihirana_core::model::{Book, HymnSummary, Hymnal};
use fihirana_core::moments::{self, Suggestion};
use fihirana_core::plan::{self, PlanDraft, PlanSpec};
use fihirana_core::profile::{self, Cycle, Profile};
use fihirana_core::query::{self, Reply, Scope};
use fihirana_core::quote::{self, Quote, VerseId};
use fihirana_core::reference;
use fihirana_core::related::{self, Related};
use fihirana_core::repository::{
    ContentRepository, RepositoryError, RepositoryResult, UpdateRepository,
};

const AGENDA_DAYS: usize = 60;

pub trait Contents: ContentRepository + EchoRepository + Send {}

impl<T: ContentRepository + EchoRepository + Send> Contents for T {}

pub trait Updates: UpdateRepository + Send {}

impl<T: UpdateRepository + Send> Updates for T {}

pub struct Library {
    repository: Box<dyn Contents>,
    updates: Box<dyn Updates>,
    profiles: Vec<Profile>,
    church: Church,
}

impl Library {
    pub fn new(
        mut repository: Box<dyn Contents>,
        updates: Box<dyn Updates>,
    ) -> RepositoryResult<Self> {
        let profiles: Vec<Profile> = document::read(repository.as_ref(), profile::DOCUMENT)?;
        let first = profiles
            .first()
            .cloned()
            .ok_or_else(|| RepositoryError("aucun profil d’église".into()))?;
        repository.show_only(&first.hymnals)?;
        let published = published::saved(updates.as_ref(), &first.lectionary.document)?;
        Ok(Self {
            church: Church::open(repository.as_ref(), first, published)?,
            profiles,
            updates,
            repository,
        })
    }

    pub fn profiles(&self) -> &[Profile] {
        &self.profiles
    }

    pub fn choose(&mut self, id: &str) -> RepositoryResult<&Profile> {
        let profile = self
            .profiles
            .iter()
            .find(|profile| profile.id == id)
            .or(self.profiles.first())
            .cloned()
            .ok_or_else(|| RepositoryError("aucun profil d’église".into()))?;
        self.repository.show_only(&profile.hymnals)?;
        let published = published::saved(self.updates.as_ref(), &profile.lectionary.document)?;
        self.church = Church::open(self.repository.as_ref(), profile, published)?;
        Ok(&self.church.profile)
    }

    /// Absent : les lectures de cette Église ne dépendent d’aucune publication.
    pub fn freshness(&self, today: Date) -> RepositoryResult<Option<Freshness>> {
        let source = &self.church.profile.lectionary;
        if source.cycle != Cycle::Dated {
            return Ok(None);
        }
        let checked = self.updates.update(&source.document)?.map(|u| u.checked);
        let until = self.church.lectionary.until();
        Ok(Some(Freshness::new(until, checked, today)))
    }

    pub fn keep_published(&mut self, days: Vec<DatedDay>, checked: Date) -> RepositoryResult<()> {
        let Profile { id, lectionary, .. } = self.church.profile.clone();
        published::save(self.updates.as_ref(), &lectionary.document, days, checked)?;
        self.choose(&id).map(|_| ())
    }

    pub fn ask(&self, input: &str, scope: Scope) -> RepositoryResult<Reply> {
        query::reply(
            self.repository.as_ref(),
            self.church.profile.main_hymnal(),
            input,
            scope,
        )
    }

    pub fn related(&self, input: &str) -> RepositoryResult<Vec<Related>> {
        let contents = self.repository.as_ref();
        related::around(
            contents,
            contents,
            &self.church.pairings,
            self.church.profile.main_hymnal(),
            input,
        )
    }

    pub fn celebrations(
        &self,
        input: &str,
        from: Date,
        setting: Option<SeriesSetting>,
    ) -> Vec<Celebration> {
        let index = self.repository.book_index();
        let ranges = reference::parse(input, index).unwrap_or_default();
        related::celebrations(
            self.church.lectionary.as_ref(),
            index,
            &ranges,
            from,
            setting,
        )
    }

    pub fn suggestions(&self, date: Date, hour: u32) -> RepositoryResult<Vec<Suggestion>> {
        let moments = &self.church.profile.moments;
        moments::suggestions(self.repository.as_ref(), moments, date, hour)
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

    pub fn sunday(&self, from: Date, direction: Direction, setting: SeriesSetting) -> DayReadings {
        self.church.lectionary.nearest(from, direction, setting)
    }

    pub fn draft_plan(&self, spec: &PlanSpec) -> RepositoryResult<PlanDraft> {
        plan::draft(self.repository.as_ref(), spec)
    }

    pub fn agenda(&self, from: Date, setting: Option<SeriesSetting>) -> Vec<AgendaDay> {
        agenda::upcoming(self.church.lectionary.as_ref(), from, AGENDA_DAYS, setting)
    }

    pub fn liturgy(&self) -> &[Service] {
        &self.church.liturgy
    }
}
