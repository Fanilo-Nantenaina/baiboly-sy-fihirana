//! Recherche par débuts de mots, dans l’ordre des livres, comme FTS5 dans l’app Android.

use crate::catalog::Holding;
use crate::hymns::HymnText;
use crate::repository::{PartsRepository, first_line, words};
use crate::shelves::Loaded;
use crate::snippet::snippet;
use fihirana_core::model::{Book, Hit, HitGroup, Hymnal, Kind, Page};
use fihirana_core::naming::Name;
use fihirana_core::prayers::{self, Prayer, PrayerGroup};
use fihirana_core::repository::RepositoryResult;
use fihirana_core::sought::{Sought, Words, open_hymn};
use fihirana_core::text::{fold, searchable};
use std::collections::{BTreeSet, HashMap};

/// Textes d’un livre, d’un recueil ou d’une Église, sans accents, un par ligne ; chaque mot suit une espace.
#[derive(Default)]
pub(crate) struct Field {
    folded: String,
    ends: Vec<usize>,
    /// Chapitre et verset, numéro du chant, ou rang de la prière.
    keys: Vec<(u32, u32)>,
}

pub(crate) type Fields = HashMap<String, Field>;

impl Field {
    fn push(&mut self, key: (u32, u32), text: &str) {
        let folded = fold(text);
        self.folded.push(' ');
        self.folded.push_str(&folded);
        self.folded.push('\n');
        self.ends.push(self.folded.len());
        self.keys.push(key);
    }

    /// Lignes où un mot commence ainsi.
    fn rows(&self, start: &str) -> Vec<usize> {
        let mut rows = Vec::new();
        let mut row = 0;
        for (at, _) in self.folded.match_indices(&format!(" {start}")) {
            while self.ends[row] <= at {
                row += 1;
            }
            rows.push(row);
        }
        rows.dedup();
        rows
    }
}

fn hymn_body(loaded: &Loaded, hymn: &HymnText) -> String {
    let words = words(loaded, hymn);
    let stanzas = words.iter().flat_map(|words| &words.stanzas);
    let refrain = words.iter().flat_map(|words| &words.refrain).flatten();
    let titles = hymn.title.iter().chain(&hymn.subtitle);
    let lines = stanzas.flat_map(|stanza| &stanza.lines);
    searchable(titles.chain(lines).chain(refrain))
}

fn prayers_of(loaded: &Loaded, church: &str) -> Vec<Prayer> {
    let json = loaded.documents.get(&prayers::document(church));
    let groups: Vec<PrayerGroup> = json
        .and_then(|json| serde_json::from_str(json).ok())
        .unwrap_or_default();
    groups.into_iter().flat_map(|group| group.prayers).collect()
}

enum Source<'a> {
    Book(&'a Book),
    Hymnal(&'a Hymnal),
    Church(&'a str),
}

impl Source<'_> {
    fn id(&self) -> &str {
        match self {
            Self::Book(book) => &book.id,
            Self::Hymnal(hymnal) => &hymnal.id,
            Self::Church(church) => church,
        }
    }

    /// Le nom de Jésus s’y lit comme l’Église choisie le dit, et non comme il est imprimé.
    fn is_renamed(&self, name: Name) -> bool {
        match self {
            Self::Book(_) => name.is_read_in_the_bible(),
            Self::Hymnal(hymnal) => name.is_sung_in(&hymnal.id),
            Self::Church(_) => true,
        }
    }

    fn opens(&self, loaded: &Loaded, key: (u32, u32), words: &Words) -> bool {
        let Self::Hymnal(hymnal) = self else {
            return false;
        };
        let hymn = loaded.hymnals.get(&hymnal.id).and_then(|h| h.get(&key.0));
        hymn.is_some_and(|hymn| {
            let first_line = first_line(loaded, hymn).unwrap_or_default();
            open_hymn(words, first_line, &hymn_body(loaded, hymn))
        })
    }

    fn field(&self, loaded: &Loaded) -> Field {
        let mut field = Field::default();
        match self {
            Self::Book(book) => {
                for (verses, chapter) in loaded.books.get(&book.id).into_iter().flatten().zip(1..) {
                    for verse in verses {
                        field.push((chapter, verse.n), &verse.text);
                    }
                }
            }
            Self::Hymnal(hymnal) => {
                let hymns = loaded.hymnals.get(&hymnal.id).into_iter().flatten();
                for (number, hymn) in hymns.filter(|(_, hymn)| hymn.copy_of.is_none()) {
                    field.push((*number, 0), &hymn_body(loaded, hymn));
                }
            }
            Self::Church(church) => {
                for (prayer, rank) in prayers_of(loaded, church).iter().zip(0..) {
                    field.push((rank, 0), &prayer.searchable());
                }
            }
        }
        field
    }

    fn hit(&self, loaded: &Loaded, key: (u32, u32), terms: &[String]) -> Option<Hit> {
        let (target, label, body) = match self {
            Self::Book(book) => {
                let (chapter, n) = key;
                let verses = loaded.books.get(&book.id)?.get(chapter as usize - 1)?;
                (
                    format!("{} {chapter}:{n}", book.abbrev),
                    format!("{} {chapter}:{n}", book.name),
                    verses.get(n as usize - 1)?.text.clone(),
                )
            }
            Self::Hymnal(hymnal) => {
                let hymn = loaded.hymnals.get(&hymnal.id)?.get(&key.0)?;
                let mark = hymnal.mark(key.0);
                let mut places = vec![format!("{} {mark}", hymnal.name)];
                places.extend(hymn.also.iter().cloned());
                let opening = first_line(loaded, hymn).unwrap_or_default();
                (
                    format!("{} {mark}", hymnal.id),
                    format!("{} — {opening}", places.join(" · ")),
                    hymn_body(loaded, hymn),
                )
            }
            Self::Church(church) => {
                let prayers = prayers_of(loaded, church);
                let prayer = prayers.get(key.0 as usize)?;
                (
                    prayer.query(church),
                    prayer.title.clone(),
                    prayer.searchable(),
                )
            }
        };
        Some(Hit {
            target,
            label,
            snippet: snippet(&body, terms),
            opening: false,
        })
    }
}

/// Lignes où le mot se trouve, sous l’une ou l’autre de ses formes.
fn rows_with(field: &Field, forms: &[String]) -> BTreeSet<usize> {
    forms.iter().flat_map(|form| field.rows(form)).collect()
}

/// Lignes où tous les mots se trouvent.
fn rows_with_all(field: &Field, words: &Words) -> BTreeSet<usize> {
    let mut words = words.iter().map(|forms| rows_with(field, forms));
    let first = words.next().unwrap_or_default();
    words.fold(first, |rows, found| &rows & &found)
}

/// Les textes dans l’ordre des livres, les chants qui s’ouvrent sur ces mots d’abord.
fn group(loaded: &Loaded, sources: &[Source], sought: &Sought, name: Name, page: Page) -> HitGroup {
    let mut found = Vec::new();
    for source in sources {
        let Some(field) = loaded.fields.get(source.id()) else {
            continue;
        };
        let words = if source.is_renamed(name) {
            &sought.said
        } else {
            &sought.printed
        };
        for row in rows_with_all(field, words) {
            let key = field.keys[row];
            let opening = source.opens(loaded, key, words);
            found.push((opening, source, key, words));
        }
    }
    found.sort_by_key(|(opening, ..)| !opening);
    let shown = found
        .iter()
        .skip(page.from as usize)
        .take(page.limit as usize);
    HitGroup {
        total: found.len() as u32,
        hits: shown
            .filter_map(|(opening, source, key, words)| {
                let hit = source.hit(loaded, *key, &words.concat())?;
                Some(Hit {
                    opening: *opening,
                    ..hit
                })
            })
            .collect(),
    }
}

impl PartsRepository {
    fn churches(&self) -> Vec<&str> {
        let held = self.shelves.catalog.holdings();
        let mut churches: Vec<&str> = held
            .filter_map(|(_, held)| match held {
                Holding::Document(id) => id.strip_prefix("vavaka/"),
                _ => None,
            })
            .collect();
        churches.sort_unstable();
        churches
    }

    fn hope_for_everything(&self) -> RepositoryResult<()> {
        let wanted = |held: &Holding| match held {
            Holding::Book(_) => true,
            Holding::Document(id) => id.starts_with("vavaka/"),
            Holding::Hymns(hymnal, ..) => self.shown.contains(hymnal),
            _ => false,
        };
        let held = self.shelves.catalog.holdings();
        let parts = held.filter(|(_, held)| wanted(held)).map(|(part, _)| part);
        self.shelves.hope_for(parts)
    }

    pub(crate) fn find(&self, query: &str, kind: Kind, page: Page) -> RepositoryResult<HitGroup> {
        let sought = Sought::new(query, self.name);
        if sought.is_empty() {
            return Ok(HitGroup::default());
        }
        self.hope_for_everything()?;
        let catalog = &self.shelves.catalog;
        let sources: Vec<Source> = match kind {
            Kind::Hymns => catalog.hymnals.iter().map(Source::Hymnal).collect(),
            Kind::Prayers => self.churches().into_iter().map(Source::Church).collect(),
            Kind::Verses => catalog.books.iter().map(Source::Book).collect(),
        };
        let mut loaded = self.shelves.lock();
        for source in &sources {
            loaded.prepare(source);
        }
        let find = |sources: &[Source]| group(&loaded, sources, &sought, self.name, page);
        if kind == Kind::Verses {
            return Ok(find(&sources));
        }
        let (own, others): (Vec<Source>, Vec<Source>) = sources
            .into_iter()
            .partition(|source| self.shown.iter().any(|id| id == source.id()));
        let found = find(&own);
        if kind == Kind::Prayers && found.total == 0 {
            return Ok(find(&others));
        }
        Ok(found)
    }
}

impl Loaded {
    /// Un texte arrivé depuis la dernière recherche s’ajoute ; un recueil peut arriver en plusieurs fois.
    fn prepare(&mut self, source: &Source) {
        let expected = match source {
            Source::Book(book) => self
                .books
                .get(&book.id)
                .map(|c| c.iter().map(Vec::len).sum()),
            Source::Hymnal(hymnal) => self
                .hymnals
                .get(&hymnal.id)
                .map(|hymns| hymns.values().filter(|hymn| hymn.copy_of.is_none()).count()),
            Source::Church(church) => Some(prayers_of(self, church).len()),
        };
        let expected: usize = expected.unwrap_or_default();
        let known = self.fields.get(source.id()).map_or(0, |f| f.keys.len());
        if known != expected {
            let field = source.field(self);
            self.fields.insert(source.id().to_owned(), field);
        }
    }
}
