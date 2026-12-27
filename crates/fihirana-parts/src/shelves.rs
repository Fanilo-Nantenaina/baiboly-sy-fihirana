use crate::bible::{self, Chapters};
use crate::catalog::{BASE, Catalog, DOCUMENT, Holding};
use crate::hymns::{self, HymnText};
use crate::links::{self, HymnLinks, HymnRef, VerseLinks, VerseRanks};
use crate::search::Fields;
use crate::{documents, squeeze};
use fihirana_core::repository::{RepositoryError, RepositoryResult};
use serde::Serialize;
use std::collections::{BTreeMap, BTreeSet, HashMap};
use std::sync::{Mutex, MutexGuard};

/// Morceaux qui ont manqué à la dernière question.
#[derive(Serialize, Clone, Default, Debug, PartialEq)]
pub struct Wanted {
    /// Sans eux, pas de réponse.
    pub needed: BTreeSet<String>,
    /// La réponse serait plus complète.
    pub useful: BTreeSet<String>,
}

#[derive(Default)]
pub(crate) struct Loaded {
    pub parts: BTreeSet<String>,
    pub documents: HashMap<String, String>,
    pub books: HashMap<String, Chapters>,
    pub hymnals: HashMap<String, BTreeMap<u32, HymnText>>,
    /// Exemplaire d’un chant dans chaque recueil : celui-ci, puis l’original.
    pub copies: HashMap<(String, HymnRef), u32>,
    pub verse_links: VerseLinks,
    pub hymn_links: Vec<HymnLinks>,
    pub fields: Fields,
    wanted: Wanted,
    without: BTreeSet<String>,
}

/// Les morceaux déjà lus ; ceux qui manquent se demandent en route.
pub struct Shelves {
    pub(crate) catalog: Catalog,
    loaded: Mutex<Loaded>,
}

fn unreadable(name: &str) -> RepositoryError {
    RepositoryError(format!("morceau illisible : {name}"))
}

impl Shelves {
    pub fn open(base: &[u8]) -> RepositoryResult<Self> {
        let documents: HashMap<_, _> = documents::read(&squeeze::unpack_text(base)?)
            .into_iter()
            .collect();
        let catalog = documents.get(DOCUMENT).ok_or_else(|| unreadable(BASE))?;
        Ok(Self {
            catalog: serde_json::from_str(catalog).map_err(|e| RepositoryError(e.to_string()))?,
            loaded: Mutex::new(Loaded {
                parts: [BASE.to_owned()].into(),
                documents,
                ..Default::default()
            }),
        })
    }

    pub fn catalog(&self) -> &Catalog {
        &self.catalog
    }

    pub(crate) fn lock(&self) -> MutexGuard<'_, Loaded> {
        self.loaded.lock().unwrap_or_else(|e| e.into_inner())
    }

    pub fn load(&self, name: &str, packed: &[u8]) -> RepositoryResult<()> {
        if self.lock().parts.contains(name) {
            return Ok(());
        }
        let mut parts = self.catalog.parts.iter();
        let (_, holdings) = parts
            .find(|(part, _)| part == name)
            .ok_or_else(|| unreadable(name))?;
        let bytes = squeeze::unpack(packed)?;
        let ranks = VerseRanks::new(&self.catalog.books, &self.catalog.sizes);
        let text = || str::from_utf8(&bytes).map_err(|_| unreadable(name));
        let mut loaded = self.lock();
        match holdings.first().ok_or_else(|| unreadable(name))? {
            Holding::Document(_) => loaded.documents.extend(documents::read(text()?)),
            Holding::Book(_) => loaded.books.extend(bible::read(text()?)),
            Holding::Hymns(..) => {
                for (hymnal, hymns) in hymns::read(text()?) {
                    loaded.add_hymns(&hymnal, hymns);
                }
            }
            Holding::VerseLinks => {
                loaded.verse_links =
                    links::read_verses(&bytes, &ranks).ok_or_else(|| unreadable(name))?;
            }
            Holding::HymnLinks(_) => {
                let links = links::read_hymns(&bytes, &ranks);
                loaded
                    .hymn_links
                    .push(links.ok_or_else(|| unreadable(name))?);
            }
        }
        loaded.parts.insert(name.to_owned());
        Ok(())
    }

    /// Avant une question : les morceaux dont il faut se passer.
    pub fn without(&self, parts: BTreeSet<String>) {
        let mut loaded = self.lock();
        loaded.wanted = Wanted::default();
        loaded.without = parts;
    }

    pub fn wanted(&self) -> Wanted {
        self.lock().wanted.clone()
    }

    /// Les morceaux sont là ; sinon, ils sont notés et la question s’arrête.
    pub(crate) fn need<'a>(
        &self,
        parts: impl IntoIterator<Item = &'a str>,
    ) -> RepositoryResult<()> {
        let mut loaded = self.lock();
        let missing: BTreeSet<String> = parts
            .into_iter()
            .filter(|part| !loaded.parts.contains(*part))
            .map(str::to_owned)
            .collect();
        if missing.is_empty() {
            return Ok(());
        }
        loaded.wanted.needed.extend(missing);
        Err(RepositoryError("morceaux attendus".into()))
    }

    /// Les morceaux sont là, ou l’on s’en passe ; sinon, ils sont notés et la question s’arrête.
    pub(crate) fn hope_for<'a>(
        &self,
        parts: impl IntoIterator<Item = &'a str>,
    ) -> RepositoryResult<()> {
        let mut loaded = self.lock();
        let missing: BTreeSet<String> = parts
            .into_iter()
            .filter(|part| !loaded.parts.contains(*part) && !loaded.without.contains(*part))
            .map(str::to_owned)
            .collect();
        if missing.is_empty() {
            return Ok(());
        }
        loaded.wanted.useful.extend(missing);
        Err(RepositoryError("morceaux utiles attendus".into()))
    }

    /// Ce que l’on garde sur l’appareil, dans l’ordre où l’on en aura besoin.
    pub fn in_order_of_use(&self, sources: &[String]) -> Vec<String> {
        let rank = |held: &Holding| match held {
            Holding::Document(id) if sources.iter().any(|s| id.ends_with(&format!("/{s}"))) => 0,
            Holding::Hymns(hymnal, ..) if sources.contains(hymnal) => 1,
            Holding::HymnLinks(hymnal) if sources.contains(hymnal) => 2,
            Holding::Book(id) => match self.testament(id) {
                Some("NT") => 3,
                _ => 4,
            },
            Holding::VerseLinks => 5,
            Holding::Document(_) => 6,
            Holding::Hymns(..) | Holding::HymnLinks(_) => 7,
        };
        const OTHER_CHURCHES: u8 = 7;
        let mut parts: Vec<(u8, &str)> = Vec::new();
        for (name, holdings) in &self.catalog.parts {
            let first = holdings.iter().map(rank).min().unwrap_or(OTHER_CHURCHES);
            parts.push((first, name));
        }
        parts.retain(|(rank, _)| *rank < OTHER_CHURCHES);
        parts.sort_by_key(|(rank, _)| *rank);
        parts.into_iter().map(|(_, name)| name.to_owned()).collect()
    }

    fn testament(&self, id: &str) -> Option<&str> {
        let mut books = self.catalog.books.iter();
        books
            .find(|book| book.id == id)
            .map(|book| book.testament.as_str())
    }
}

impl Loaded {
    fn add_hymns(&mut self, hymnal: &str, hymns: Vec<HymnText>) {
        for hymn in &hymns {
            let own = (hymnal.to_owned(), hymn.number);
            let original = hymn.copy_of.clone().unwrap_or(own);
            let copy = self.copies.entry((hymnal.to_owned(), original));
            let copy = copy.or_insert(hymn.number);
            *copy = hymn.number.min(*copy);
        }
        let known = self.hymnals.entry(hymnal.to_owned()).or_default();
        known.extend(hymns.into_iter().map(|hymn| (hymn.number, hymn)));
    }
}
