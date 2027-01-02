use crate::document;
use crate::library::Contents;
use fihirana_core::echoes::{Echo, EchoRepository, HymnId};
use fihirana_core::liturgy::Service;
use fihirana_core::model::{Book, HitGroup, Hymn, HymnSummary, Hymnal, Kind, Page, Passage};
use fihirana_core::naming::{Name, SayName};
use fihirana_core::plan::ChapterSize;
use fihirana_core::prayers::PrayerGroup;
use fihirana_core::profile::Profile;
use fihirana_core::reference::{BookIndex, Range};
use fihirana_core::repository::{ContentRepository, HymnNeighbors, RepositoryResult};

/// Les textes communs, tels que l’Église choisie les dit.
pub struct Spoken {
    contents: Box<dyn Contents>,
    name: Name,
}

impl Spoken {
    pub fn new(contents: Box<dyn Contents>) -> Self {
        Self {
            contents,
            name: Name::default(),
        }
    }

    pub fn suit(&mut self, church: &Profile) -> RepositoryResult<()> {
        self.name = if church.jesoa {
            Name::Jesoa
        } else {
            Name::Jesosy
        };
        self.contents.show_only(&church.sources(), self.name)
    }

    /// Le livre du FFPM a ses propres cérémonies, et une Église peut les reprendre.
    pub fn rite(&self, id: &str) -> RepositoryResult<Vec<Service>> {
        self.said(document::read(self, id))
    }

    fn said<T: SayName>(&self, read: RepositoryResult<T>) -> RepositoryResult<T> {
        let mut text = read?;
        text.say(self.name);
        Ok(text)
    }

    fn listed<T: SayName>(&self, hymnal: &str, read: RepositoryResult<T>) -> RepositoryResult<T> {
        if self.name.is_sung_in(hymnal) {
            return self.said(read);
        }
        read
    }
}

impl ContentRepository for Spoken {
    fn books(&self) -> &[Book] {
        self.contents.books()
    }

    fn book_index(&self) -> &BookIndex {
        self.contents.book_index()
    }

    fn hymnals(&self) -> RepositoryResult<Vec<Hymnal>> {
        self.contents.hymnals()
    }

    fn hymn_index(&self, hymnal: &str) -> RepositoryResult<Vec<HymnSummary>> {
        self.listed(hymnal, self.contents.hymn_index(hymnal))
    }

    fn hymn(&self, hymnal: &str, number: u32) -> RepositoryResult<Option<Hymn>> {
        self.said(self.contents.hymn(hymnal, number))
    }

    fn hymn_neighbors(&self, hymnal: &str, number: u32) -> RepositoryResult<HymnNeighbors> {
        self.listed(hymnal, self.contents.hymn_neighbors(hymnal, number))
    }

    fn chapter_sizes(&self) -> RepositoryResult<Vec<ChapterSize>> {
        self.contents.chapter_sizes()
    }

    fn passage(&self, range: &Range) -> RepositoryResult<Option<Passage>> {
        self.said(self.contents.passage(range))
    }

    fn holds(&self, range: &Range) -> bool {
        self.contents.holds(range)
    }

    fn hits(&self, query: &str, kind: Kind, page: Page) -> RepositoryResult<HitGroup> {
        let read = self.contents.hits(query, kind, page);
        if kind == Kind::Verses && !self.name.is_read_in_the_bible() {
            return read;
        }
        self.said(read)
    }

    fn prayers(&self, church: &str) -> RepositoryResult<Vec<PrayerGroup>> {
        self.said(self.contents.prayers(church))
    }

    /// Chaque Église écrit ses propres documents à sa façon.
    fn document(&self, id: &str) -> RepositoryResult<Option<String>> {
        self.contents.document(id)
    }
}

impl EchoRepository for Spoken {
    fn echoes_of(&self, range: &Range) -> RepositoryResult<Vec<Echo>> {
        self.contents.echoes_of(range)
    }

    fn verses_sung(&self, hymnal: &str, number: u32) -> RepositoryResult<Vec<Echo>> {
        self.contents.verses_sung(hymnal, number)
    }

    fn hymns_singing(&self, range: &Range) -> RepositoryResult<Vec<HymnId>> {
        self.contents.hymns_singing(range)
    }

    fn kindred_hymns(&self, hymnal: &str, number: u32) -> RepositoryResult<Vec<HymnId>> {
        self.contents.kindred_hymns(hymnal, number)
    }
}
