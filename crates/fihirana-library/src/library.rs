use crate::church::Church;
use crate::document;
use crate::published::{Freshness, PublishedReadings};
use crate::spoken::Spoken;
use fihirana_core::agenda::{self, AgendaDay, AgendaVerse};
use fihirana_core::annotations::{self, AnnotatedVerse, Annotation};
use fihirana_core::calendar::{Celebration, Date};
use fihirana_core::daily::{self, Picks};
use fihirana_core::devotion::Devotion;
use fihirana_core::echoes::EchoRepository;
use fihirana_core::failure::Failure;
use fihirana_core::lectionary::{
    self, DatedDay, DayReadings, Direction, LectionaryYear, SeriesSetting, ShownDay,
};
use fihirana_core::liturgy::Service;
use fihirana_core::model::{Book, HitGroup, HymnSummary, Hymnal, Kind};
use fihirana_core::moments::{self, Suggestion};
use fihirana_core::month::{self, DayOutline};
use fihirana_core::plan::{self, PlanDraft, PlanSpec};
use fihirana_core::prayers::PrayerGroup;
use fihirana_core::profile::{self, Cycle, Profile};
use fihirana_core::proposals;
use fihirana_core::query::{self, Reply, Scope};
use fihirana_core::quote::{self, Quote, VerseId};
use fihirana_core::reference;
use fihirana_core::related::{self, Related};
use fihirana_core::repository::{ContentRepository, RepositoryResult, SourceChoice};
use fihirana_core::shelf::{Entry, Shelf};
use fihirana_core::themes::{self, ThemeEntries};
use serde::Serialize;

const AGENDA_DAYS: usize = 72;
const AGENDA_VERSES: i64 = 366;

pub trait Contents: ContentRepository + EchoRepository + SourceChoice + Send {}

impl<T: ContentRepository + EchoRepository + SourceChoice + Send> Contents for T {}

type Published = Box<dyn PublishedReadings + Send>;

/// Un jour et, si son Église n’y associe aucun chant, ceux que l’app propose à chaque lecture.
#[derive(Serialize)]
pub struct Sunday {
    #[serde(flatten)]
    day: ShownDay,
    proposed: Vec<Vec<Entry>>,
}

/// Ce que l’écran d’accueil et les rappels montrent sans ouvrir l’app.
#[derive(Serialize)]
pub struct Agenda {
    pub days: Vec<AgendaDay>,
    pub verses: Vec<AgendaVerse>,
}

pub struct Library {
    repository: Spoken,
    published: Published,
    profiles: Vec<Profile>,
    church: Church,
    picks: Vec<Picks>,
}

pub fn profiles(contents: &dyn Contents) -> RepositoryResult<Vec<Profile>> {
    document::read(contents, profile::DOCUMENT)
}

/// L’Église demandée, ou la première.
fn church(profiles: &[Profile], id: Option<&str>) -> RepositoryResult<Profile> {
    let asked = profiles.iter().find(|p| Some(p.id.as_str()) == id);
    let church = asked.or(profiles.first()).cloned();
    church.ok_or_else(|| Failure::content("aucun profil d’église"))
}

/// Une lecture reçue qui ne s’ouvre pas dans cette Baiboly est laissée de côté.
fn opened(
    contents: &dyn ContentRepository,
    published: &dyn PublishedReadings,
    profile: Profile,
    profiles: &[Profile],
) -> RepositoryResult<Church> {
    let mut days = published.days(&profile.lectionary.document)?;
    for day in &mut days {
        day.readings
            .retain(|named| reference::stands(contents, &named.reading.reference));
    }
    days.retain(|day| !day.readings.is_empty());
    Church::open(contents, profile, profiles, days)
}

impl Library {
    pub fn new(
        contents: Box<dyn Contents>,
        published: Published,
        id: Option<&str>,
    ) -> RepositoryResult<Self> {
        let profiles = profiles(contents.as_ref())?;
        let first = church(&profiles, id)?;
        let mut repository = Spoken::new(contents);
        repository.suit(&first)?;
        Ok(Self {
            church: opened(&repository, published.as_ref(), first, &profiles)?,
            picks: document::read(&repository, daily::DOCUMENT)?,
            profiles,
            published,
            repository,
        })
    }

    pub fn profiles(&self) -> &[Profile] {
        &self.profiles
    }

    pub fn profile(&self) -> &Profile {
        &self.church.profile
    }

    pub fn choose(&mut self, id: &str) -> RepositoryResult<&Profile> {
        let profile = church(&self.profiles, Some(id))?;
        self.repository.suit(&profile)?;
        let (contents, published) = (&self.repository, self.published.as_ref());
        self.church = opened(contents, published, profile, &self.profiles)?;
        Ok(&self.church.profile)
    }

    /// Absent : les lectures de cette Église ne dépendent d’aucune publication.
    pub fn freshness(&self, today: Date) -> RepositoryResult<Option<Freshness>> {
        let source = &self.church.profile.lectionary;
        if source.cycle != Cycle::Dated {
            return Ok(None);
        }
        let checked = self.published.checked(&source.document)?;
        let until = self.church.lectionary.until();
        Ok(Some(Freshness::new(until, checked, today)))
    }

    pub fn keep_published(&mut self, days: Vec<DatedDay>, checked: Date) -> RepositoryResult<()> {
        let Profile { id, lectionary, .. } = self.church.profile.clone();
        self.published.keep(&lectionary.document, days, checked)?;
        self.choose(&id).map(|_| ())
    }

    pub fn ask(&self, input: &str, scope: Scope) -> RepositoryResult<Reply> {
        query::reply(
            &self.repository,
            self.church.profile.main_hymnal(),
            input,
            scope,
        )
    }

    pub fn more_hits(
        &self,
        input: &str,
        kind: Kind,
        from: u32,
        to: u32,
    ) -> RepositoryResult<HitGroup> {
        query::more(&self.repository, input.trim(), kind, from, to)
    }

    pub fn related(&self, input: &str) -> RepositoryResult<Vec<Related>> {
        let contents = &self.repository;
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
        moments::suggestions(&self.repository, moments, date, hour)
    }

    pub fn quote_verses(&self, selection: &[VerseId]) -> RepositoryResult<Quote> {
        quote::verses(&self.repository, selection)
    }

    pub fn quote_hymn(&self, hymnal: &str, number: u32) -> RepositoryResult<String> {
        self.repository
            .hymn(hymnal, number)?
            .map(|hymn| quote::hymn(&hymn))
            .ok_or_else(|| Failure::not_found(format!("chant absent : {hymnal} {number}")))
    }

    pub fn prayers(&self, church: &str) -> RepositoryResult<Vec<PrayerGroup>> {
        self.repository.prayers(church)
    }

    pub fn quote_prayer(&self, church: &str, id: &str) -> RepositoryResult<String> {
        let groups = self.repository.prayers(church)?;
        let mut prayers = groups.iter().flat_map(|group| &group.prayers);
        let profile = self.profiles.iter().find(|profile| profile.id == church);
        let voices = profile.and_then(|profile| profile.liturgy.as_ref());
        prayers
            .find(|prayer| prayer.id == id)
            .map(|prayer| quote::prayer(prayer, voices))
            .ok_or_else(|| Failure::not_found(format!("prière absente : {church} {id}")))
    }

    pub fn annotated(&self, annotations: Vec<Annotation>) -> RepositoryResult<Vec<AnnotatedVerse>> {
        annotations::in_book_order(&self.repository, annotations)
    }

    pub fn renewed(&self, shelf: Shelf) -> RepositoryResult<Shelf> {
        let main_hymnal = self.church.profile.main_hymnal();
        let openings = &self.church.openings;
        openings.renewed(&self.repository, main_hymnal, shelf)
    }

    /// Sans ce que l’app ne saurait ouvrir : le site l’a mal écrit, ou l’app ne l’a pas.
    pub fn openable(&self, mut devotion: Devotion) -> RepositoryResult<Devotion> {
        let mut links = Vec::new();
        for link in devotion.links {
            if let Some(Entry { detail, .. }) = self.ask(&link.query, Scope::All)?.entry {
                links.push(Entry { detail, ..link });
            }
        }
        devotion.links = links;
        Ok(devotion)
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

    /// Le jour demandé, réduit à ce qui en est sûr, et les chants proposés à chaque lecture.
    fn day(
        &self,
        from: Date,
        direction: Direction,
        setting: Option<SeriesSetting>,
    ) -> RepositoryResult<(DayReadings, Vec<Vec<Entry>>)> {
        let series = setting.unwrap_or(SeriesSetting::ANY);
        let mut day = self.church.lectionary.nearest(from, direction, series);
        day.readings = day.known(setting.is_some()).cloned().collect();
        let contents = &self.repository;
        let proposed = proposals::for_day(
            contents,
            contents,
            &self.church.pairings,
            self.church.profile.main_hymnal(),
            &day,
        )?;
        Ok((day, proposed))
    }

    pub fn sunday(
        &self,
        from: Date,
        direction: Direction,
        setting: Option<SeriesSetting>,
    ) -> RepositoryResult<Sunday> {
        let (day, proposed) = self.day(from, direction, setting)?;
        let day = ShownDay::new(day, true);
        Ok(Sunday { day, proposed })
    }

    /// Chants à proposer aux places du culte de ce jour.
    pub fn themes(
        &self,
        from: Date,
        setting: Option<SeriesSetting>,
    ) -> RepositoryResult<Vec<ThemeEntries>> {
        let (day, proposed) = self.day(from, Direction::Forward, setting)?;
        let profile = &self.church.profile;
        let contents = &self.repository;
        themes::proposed(contents, profile, &day, &proposed)
    }

    pub fn lectionary_years(
        &self,
        today: Date,
        setting: Option<SeriesSetting>,
    ) -> Vec<LectionaryYear> {
        lectionary::years(self.church.lectionary.as_ref(), today, setting)
    }

    pub fn lectionary_year(&self, year: i32, setting: Option<SeriesSetting>) -> Vec<ShownDay> {
        lectionary::whole_year(self.church.lectionary.as_ref(), year, setting)
    }

    pub fn month(&self, year: i32, month: u32, setting: Option<SeriesSetting>) -> Vec<DayOutline> {
        month::outline(self.church.lectionary.as_ref(), year, month, setting)
    }

    pub fn daily_verse(&self, date: Date) -> RepositoryResult<Option<Quote>> {
        daily::verse(&self.repository, &self.picks, date)
    }

    pub fn draft_plan(&self, spec: &PlanSpec) -> RepositoryResult<PlanDraft> {
        plan::draft(&self.repository, spec)
    }

    pub fn agenda(&self, from: Date, setting: Option<SeriesSetting>) -> RepositoryResult<Agenda> {
        let mut verses = Vec::new();
        for date in (0..AGENDA_VERSES).map(|days| from.plus(days)) {
            let verse = self.daily_verse(date)?;
            verses.extend(verse.map(|quote| AgendaVerse::new(date, &quote)));
        }
        let lectionary = self.church.lectionary.as_ref();
        Ok(Agenda {
            days: agenda::upcoming(lectionary, from, AGENDA_DAYS, setting),
            verses,
        })
    }

    pub fn liturgy(&self) -> &[Service] {
        &self.church.liturgy
    }

    pub fn rite(&self, id: &str) -> RepositoryResult<Vec<Service>> {
        let mut rites = self.church.profile.rites.iter();
        match rites.find(|rite| rite.id == id) {
            Some(rite) => self.repository.rite(&rite.document),
            None => Ok(Vec::new()),
        }
    }
}
