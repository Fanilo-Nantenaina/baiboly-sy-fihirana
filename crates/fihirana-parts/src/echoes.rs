use crate::catalog::Holding;
use crate::links::HymnRef;
use crate::repository::{PartsRepository, verse_bounds};
use fihirana_core::echoes::{Echo, EchoRepository, HymnId};
use fihirana_core::reference::Range;
use fihirana_core::repository::RepositoryResult;
use std::collections::BTreeMap;

impl PartsRepository {
    fn hope_for_links(&self, wanted: impl Fn(&Holding) -> bool) -> RepositoryResult<()> {
        let held = self.shelves.catalog.holdings();
        let parts = held.filter(|(_, held)| wanted(held)).map(|(part, _)| part);
        self.shelves.hope_for(parts)
    }

    fn hope_for_hymn_links(&self, hymnals: &[String]) -> RepositoryResult<()> {
        self.hope_for_links(
            |held| matches!(held, Holding::HymnLinks(hymnal) if hymnals.contains(hymnal)),
        )
    }

    /// Le chant dont celui-ci est un autre exemplaire, ou lui-même.
    fn original(&self, (hymnal, number): &HymnRef) -> HymnRef {
        let loaded = self.shelves.lock();
        let hymn = loaded.hymnals.get(hymnal).and_then(|h| h.get(number));
        hymn.and_then(|hymn| hymn.copy_of.clone())
            .unwrap_or_else(|| (hymnal.clone(), *number))
    }

    /// Un recueil renvoie d’abord à ses propres exemplaires.
    fn own_copies(&self, hymnal: &str, hymns: Vec<HymnRef>) -> RepositoryResult<Vec<HymnRef>> {
        self.need_hymnal(hymnal)?;
        self.need_hymns(&hymns)?;
        let originals: Vec<HymnRef> = hymns.iter().map(|hymn| self.original(hymn)).collect();
        let loaded = self.shelves.lock();
        let copies = originals.into_iter().map(|original| {
            let own = (hymnal.to_owned(), original);
            match loaded.copies.get(&own) {
                Some(number) => (own.0, *number),
                None => own.1,
            }
        });
        Ok(copies.collect())
    }
}

impl EchoRepository for PartsRepository {
    fn echoes_of(&self, range: &Range) -> RepositoryResult<Vec<Echo>> {
        self.hope_for_links(|held| matches!(held, Holding::VerseLinks))?;
        let bounds = verse_bounds(range);
        let within = |(book, chapter, n): &(String, u32, u32)| {
            *book == range.book && bounds.contains(&(chapter * 1000 + n))
        };
        let loaded = self.shelves.lock();
        let pairs = loaded.verse_links.0.iter();
        let both = pairs.flat_map(|(a, b, score)| [(a, b, *score), (b, a, *score)]);
        Ok(both
            .filter(|(from, ..)| within(from))
            .map(|(_, (book, chapter, n), score)| Echo {
                book: book.clone(),
                chapter: *chapter,
                n: *n,
                score,
            })
            .collect())
    }

    fn verses_sung(&self, hymnal: &str, number: u32) -> RepositoryResult<Vec<Echo>> {
        self.hope_for_hymn_links(&[hymnal.to_owned()])?;
        let asked = (hymnal.to_owned(), number);
        self.need_hymns([&asked])?;
        let original = self.original(&asked);
        let loaded = self.shelves.lock();
        let verses = loaded.hymn_links.iter().find_map(|l| l.sung.get(&original));
        Ok(verses
            .into_iter()
            .flatten()
            .map(|((book, chapter, n), score)| Echo {
                book: book.clone(),
                chapter: *chapter,
                n: *n,
                score: *score,
            })
            .collect())
    }

    fn hymns_singing(&self, range: &Range) -> RepositoryResult<Vec<HymnId>> {
        self.hope_for_hymn_links(&self.shown)?;
        let bounds = verse_bounds(range);
        let mut found: BTreeMap<HymnRef, f32> = BTreeMap::new();
        for (hymn, verses) in self.shelves.lock().hymn_links.iter().flat_map(|l| &l.sung) {
            let sung = verses.iter().filter(|((book, chapter, n), _)| {
                *book == range.book && bounds.contains(&(chapter * 1000 + n))
            });
            let score: f32 = sung.map(|(_, score)| score).sum();
            if score > 0.0 && self.shown.contains(&hymn.0) {
                found.insert(hymn.clone(), score);
            }
        }
        self.need_hymns(found.keys())?;
        let loaded = self.shelves.lock();
        let twin = |(hymnal, number): &HymnRef| {
            let hymn = loaded.hymnals.get(hymnal).and_then(|h| h.get(number));
            hymn.is_some_and(|hymn| hymn.copy_of.is_some())
        };
        found.retain(|hymn, _| !twin(hymn));
        let mut hymns: Vec<(HymnRef, f32)> = found.into_iter().collect();
        hymns.sort_by(|(_, a), (_, b)| b.total_cmp(a));
        Ok(hymns.into_iter().map(|(hymn, _)| hymn).collect())
    }

    fn kindred_hymns(&self, hymnal: &str, number: u32) -> RepositoryResult<Vec<HymnId>> {
        self.hope_for_hymn_links(&[hymnal.to_owned()])?;
        let asked = (hymnal.to_owned(), number);
        self.need_hymns([&asked])?;
        let original = self.original(&asked);
        let near = {
            let loaded = self.shelves.lock();
            let mut links = loaded.hymn_links.iter();
            links.find_map(|l| l.kindred.get(&original).cloned())
        };
        let near = near.unwrap_or_default();
        if original == asked {
            return Ok(near);
        }
        self.own_copies(hymnal, near)
    }
}
