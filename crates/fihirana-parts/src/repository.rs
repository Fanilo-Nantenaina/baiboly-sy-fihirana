use crate::catalog::Holding;
use crate::hymns::{HymnText, Words, opening};
use crate::links::HymnRef;
use crate::shelves::{Loaded, Shelves};
use fihirana_core::model::{Book, Hymn, HymnSummary, Hymnal, Passage, PassageVerse, SearchResults};
use fihirana_core::plan::ChapterSize;
use fihirana_core::prayers::{self, PrayerGroup};
use fihirana_core::reference::{BookIndex, Range};
use fihirana_core::repository::{
    ContentRepository, HymnNeighbors, RepositoryError, RepositoryResult,
};
use std::sync::Arc;

/// Le contenu, lu dans les morceaux déjà arrivés.
pub struct PartsRepository {
    pub(crate) shelves: Arc<Shelves>,
    index: BookIndex,
    pub(crate) shown: Vec<String>,
}

/// Paroles d’un chant, au besoin chez son original ; rien si l’original n’est pas encore là.
pub(crate) fn words<'a>(loaded: &'a Loaded, hymn: &'a HymnText) -> Option<&'a Words> {
    hymn.words.as_ref().or_else(|| {
        let (hymnal, number) = hymn.copy_of.as_ref()?;
        loaded.hymnals.get(hymnal)?.get(number)?.words.as_ref()
    })
}

pub(crate) fn first_line<'a>(loaded: &'a Loaded, hymn: &'a HymnText) -> Option<&'a str> {
    match &hymn.first_line {
        Some(line) => Some(line),
        None => words(loaded, hymn).map(|words| opening(&words.stanzas)),
    }
}

/// Bornes d’une plage, un verset valant `chapitre * 1000 + verset`.
pub(crate) fn verse_bounds(range: &Range) -> std::ops::RangeInclusive<u32> {
    let first = range.from.0 * 1000 + range.from.1.unwrap_or(0);
    first..=range.to.0 * 1000 + range.to.1.unwrap_or(999)
}

impl PartsRepository {
    pub fn new(shelves: Arc<Shelves>) -> Self {
        let catalog = shelves.catalog();
        Self {
            index: BookIndex::new(&catalog.books),
            shown: catalog.hymnals.iter().map(|h| h.id.clone()).collect(),
            shelves,
        }
    }

    fn hymnal(&self, id: &str) -> Option<&Hymnal> {
        self.shelves.catalog.hymnals.iter().find(|h| h.id == id)
    }

    fn need_book(&self, id: &str) -> RepositoryResult<()> {
        let held = |held: &Holding| matches!(held, Holding::Book(book) if book == id);
        self.shelves.need(self.shelves.catalog.part(held))
    }

    /// Les tranches où ces numéros tomberaient.
    pub(crate) fn need_hymns<'a>(
        &self,
        hymns: impl IntoIterator<Item = &'a HymnRef>,
    ) -> RepositoryResult<()> {
        let catalog = &self.shelves.catalog;
        let slice = |(hymnal, number): &HymnRef| {
            let mut slices = catalog.slices(hymnal).into_iter();
            let slice = slices.find(|(_, from, to)| (*from..=*to).contains(number));
            slice.map(|(part, ..)| part)
        };
        self.shelves.need(hymns.into_iter().filter_map(slice))
    }

    fn need_originals(&self, hymns: &[HymnRef]) -> RepositoryResult<()> {
        self.need_hymns(hymns)?;
        let originals: Vec<HymnRef> = {
            let loaded = self.shelves.lock();
            let known = |(hymnal, number): &HymnRef| loaded.hymnals.get(hymnal)?.get(number);
            let copies = hymns.iter().filter_map(known);
            copies.filter_map(|hymn| hymn.copy_of.clone()).collect()
        };
        self.need_hymns(&originals)
    }

    pub(crate) fn need_hymnal(&self, hymnal: &str) -> RepositoryResult<()> {
        let slices = self.shelves.catalog.slices(hymnal);
        self.shelves.need(slices.iter().map(|(part, ..)| *part))?;
        let hymns: Vec<HymnRef> = {
            let loaded = self.shelves.lock();
            let numbers = loaded
                .hymnals
                .get(hymnal)
                .into_iter()
                .flat_map(|h| h.keys());
            numbers.map(|n| (hymnal.to_owned(), *n)).collect()
        };
        self.need_originals(&hymns)
    }

    fn summary(&self, loaded: &Loaded, hymnal: &Hymnal, hymn: &HymnText) -> HymnSummary {
        HymnSummary {
            number: hymn.number,
            mark: hymnal.mark(hymn.number),
            first_line: first_line(loaded, hymn).unwrap_or_default().to_owned(),
            section: hymn.section.clone(),
        }
    }

    /// Numéro du chant voisin, dans sa tranche ou au bord de la suivante.
    fn neighbor(&self, hymnal: &str, number: u32, forward: bool) -> RepositoryResult<Option<u32>> {
        let slices = self.shelves.catalog.slices(hymnal);
        let beyond = |(_, from, to): &&(&str, u32, u32)| match forward {
            true => *to > number,
            false => *from < number,
        };
        let slice = match forward {
            true => slices.iter().find(beyond),
            false => slices.iter().rev().find(beyond),
        };
        let Some((part, ..)) = slice else {
            return Ok(None);
        };
        self.shelves.need([*part])?;
        let loaded = self.shelves.lock();
        let hymns = loaded.hymnals.get(hymnal);
        Ok(hymns.and_then(|hymns| match forward {
            true => hymns.range(number + 1..).next().map(|(n, _)| *n),
            false => hymns.range(..number).next_back().map(|(n, _)| *n),
        }))
    }
}

impl ContentRepository for PartsRepository {
    fn books(&self) -> &[Book] {
        &self.shelves.catalog.books
    }

    fn book_index(&self) -> &BookIndex {
        &self.index
    }

    fn hymnals(&self) -> RepositoryResult<Vec<Hymnal>> {
        let hymnals = self.shelves.catalog.hymnals.iter();
        let shown = hymnals.filter(|hymnal| self.shown.contains(&hymnal.id));
        Ok(shown.cloned().collect())
    }

    fn hymn_index(&self, hymnal: &str) -> RepositoryResult<Vec<HymnSummary>> {
        let Some(naming) = self.hymnal(hymnal) else {
            return Ok(Vec::new());
        };
        self.need_hymnal(hymnal)?;
        let loaded = self.shelves.lock();
        let hymns = loaded.hymnals.get(hymnal).into_iter().flatten();
        Ok(hymns
            .map(|(_, hymn)| self.summary(&loaded, naming, hymn))
            .collect())
    }

    fn hymn(&self, hymnal: &str, number: u32) -> RepositoryResult<Option<Hymn>> {
        let Some(naming) = self.hymnal(hymnal) else {
            return Ok(None);
        };
        self.need_originals(&[(hymnal.to_owned(), number)])?;
        let loaded = self.shelves.lock();
        let Some(hymn) = loaded.hymnals.get(hymnal).and_then(|h| h.get(&number)) else {
            return Ok(None);
        };
        let words = words(&loaded, hymn);
        let HymnSummary {
            mark,
            first_line,
            section,
            ..
        } = self.summary(&loaded, naming, hymn);
        Ok(Some(Hymn {
            hymnal: naming.id.clone(),
            hymnal_name: naming.name.clone(),
            number,
            mark,
            section,
            title: hymn.title.clone(),
            subtitle: hymn.subtitle.clone(),
            note: hymn.note.clone(),
            first_line,
            stanzas: words.map(|w| w.stanzas.clone()).unwrap_or_default(),
            refrain: words.and_then(|w| w.refrain.clone()),
            refrain_first: hymn.refrain_first,
        }))
    }

    fn hymn_neighbors(&self, hymnal: &str, number: u32) -> RepositoryResult<HymnNeighbors> {
        let Some(naming) = self.hymnal(hymnal) else {
            return Ok((None, None));
        };
        let find = |forward| -> RepositoryResult<Option<HymnSummary>> {
            let Some(number) = self.neighbor(hymnal, number, forward)? else {
                return Ok(None);
            };
            self.need_originals(&[(hymnal.to_owned(), number)])?;
            let loaded = self.shelves.lock();
            let hymn = loaded.hymnals.get(hymnal).and_then(|h| h.get(&number));
            Ok(hymn.map(|hymn| self.summary(&loaded, naming, hymn)))
        };
        Ok((find(false)?, find(true)?))
    }

    fn chapter_sizes(&self) -> RepositoryResult<Vec<ChapterSize>> {
        let books = self.books().iter().zip(&self.shelves.catalog.sizes);
        let sizes = books.flat_map(|(book, sizes)| {
            sizes.iter().zip(1..).map(|(verses, chapter)| ChapterSize {
                book: book.id.clone(),
                chapter,
                verses: *verses,
            })
        });
        Ok(sizes.collect())
    }

    fn passage(&self, range: &Range) -> RepositoryResult<Option<Passage>> {
        let Some(book) = self.books().iter().find(|b| b.id == range.book) else {
            return Ok(None);
        };
        if !self.holds(range) {
            return Ok(None);
        }
        self.need_book(&range.book)?;
        let bounds = verse_bounds(range);
        let loaded = self.shelves.lock();
        let chapters = loaded.books.get(&range.book).into_iter().flatten();
        let verses = chapters
            .zip(1..)
            .skip(range.from.0.saturating_sub(1) as usize)
            .take_while(|(_, chapter)| *chapter <= range.to.0)
            .flat_map(|(verses, chapter)| verses.iter().map(move |verse| (chapter, verse)))
            .filter(|(chapter, verse)| bounds.contains(&(chapter * 1000 + verse.n)))
            .map(|(chapter, verse)| PassageVerse {
                chapter,
                verse: verse.clone(),
                links: Vec::new(),
            });
        Ok(Some(Passage {
            book: book.id.clone(),
            book_name: book.name.clone(),
            label: range.label(&book.name),
            chapter: range.from.0,
            verses: verses.collect(),
        }))
    }

    fn holds(&self, range: &Range) -> bool {
        let Some(book) = self.books().iter().position(|b| b.id == range.book) else {
            return false;
        };
        let bounds = verse_bounds(range);
        let sizes = self.shelves.catalog.sizes[book].iter().zip(1..);
        sizes
            .map(|(verses, chapter)| (chapter * 1000 + 1, chapter * 1000 + verses))
            .any(|(first, last)| first.max(*bounds.start()) <= last.min(*bounds.end()))
    }

    fn search(&self, query: &str, limit: u32) -> RepositoryResult<SearchResults> {
        self.find(query, limit as usize)
    }

    fn prayers(&self, church: &str) -> RepositoryResult<Vec<PrayerGroup>> {
        match self.document(&prayers::document(church))? {
            Some(json) => serde_json::from_str(&json).map_err(|e| RepositoryError(e.to_string())),
            None => Ok(Vec::new()),
        }
    }

    fn show_only(&mut self, sources: &[String]) -> RepositoryResult<()> {
        self.shown = sources.to_vec();
        Ok(())
    }

    fn document(&self, id: &str) -> RepositoryResult<Option<String>> {
        let held = |held: &Holding| matches!(held, Holding::Document(document) if document == id);
        self.shelves.need(self.shelves.catalog.part(held))?;
        Ok(self.shelves.lock().documents.get(id).cloned())
    }
}
