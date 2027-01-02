//! Recherche par débuts de mots, classée comme le fait FTS5 (bm25) dans l’app Android.

use crate::catalog::Holding;
use crate::hymns::HymnText;
use crate::repository::{PartsRepository, first_line, words};
use crate::shelves::Loaded;
use crate::snippet::snippet;
use fihirana_core::model::{Book, Hit, HitGroup, Hymnal, SearchResults};
use fihirana_core::naming::Name;
use fihirana_core::prayers::{self, Prayer, PrayerGroup};
use fihirana_core::repository::RepositoryResult;
use fihirana_core::sought::{Sought, Words};
use fihirana_core::text::{fold, searchable};
use std::collections::{BTreeMap, HashMap};

const SATURATION: f64 = 1.2;
const LENGTH_WEIGHT: f64 = 0.75;
const COMMON: f64 = 1e-6;

/// Textes d’un livre, d’un recueil ou d’une Église, sans accents, un par ligne ; chaque mot suit une espace.
#[derive(Default)]
pub(crate) struct Field {
    folded: String,
    ends: Vec<usize>,
    words: Vec<u32>,
    /// Chapitre et verset, numéro du chant, ou rang de la prière.
    keys: Vec<(u32, u32)>,
}

pub(crate) type Fields = HashMap<String, Field>;

impl Field {
    fn push(&mut self, key: (u32, u32), text: &str) {
        let folded = fold(text);
        self.words.push(folded.split(' ').count() as u32);
        self.folded.push(' ');
        self.folded.push_str(&folded);
        self.folded.push('\n');
        self.ends.push(self.folded.len());
        self.keys.push(key);
    }

    /// Lignes où un mot commence ainsi, et combien de fois.
    fn matches(&self, term: &str) -> Vec<(usize, u32)> {
        let mut found: Vec<(usize, u32)> = Vec::new();
        let mut row = 0;
        for (at, _) in self.folded.match_indices(&format!(" {term}")) {
            while self.ends[row] <= at {
                row += 1;
            }
            match found.last_mut() {
                Some((last, count)) if *last == row => *count += 1,
                _ => found.push((row, 1)),
            }
        }
        found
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
        })
    }
}

struct Scale {
    rarity: Vec<f64>,
    average: f64,
}

impl Scale {
    /// Rareté de chaque mot parmi tous les textes connus.
    fn new(fields: &Fields, terms: &[String]) -> Self {
        let rows: usize = fields.values().map(|f| f.keys.len()).sum();
        let words: u64 = fields
            .values()
            .flat_map(|f| &f.words)
            .map(|n| u64::from(*n))
            .sum();
        let rarity = terms.iter().map(|term| {
            let found: usize = fields.values().map(|f| f.matches(term).len()).sum();
            let ratio = (rows as f64 - found as f64 + 0.5) / (found as f64 + 0.5);
            Some(ratio.ln()).filter(|r| *r > 0.0).unwrap_or(COMMON)
        });
        Self {
            rarity: rarity.collect(),
            average: words as f64 / rows.max(1) as f64,
        }
    }

    fn score(&self, counts: &[u32], words: u32) -> f64 {
        let length = 1.0 - LENGTH_WEIGHT + LENGTH_WEIGHT * f64::from(words) / self.average;
        let terms = counts.iter().zip(&self.rarity);
        terms
            .map(|(count, rarity)| {
                let count = f64::from(*count);
                rarity * count * (SATURATION + 1.0) / (count + SATURATION * length)
            })
            .sum()
    }
}

/// Les mots cherchés et leur rareté.
struct Asking<'a> {
    words: &'a Words,
    scale: Scale,
}

impl<'a> Asking<'a> {
    fn new(fields: &Fields, words: &'a Words) -> Self {
        let scale = Scale::new(fields, &words.concat());
        Self { words, scale }
    }
}

/// Lignes où le mot se trouve, et combien de fois sous chacune de ses formes.
fn rows_with(field: &Field, forms: &[String]) -> BTreeMap<usize, Vec<u32>> {
    let mut rows: BTreeMap<usize, Vec<u32>> = BTreeMap::new();
    for (rank, form) in forms.iter().enumerate() {
        for (row, count) in field.matches(form) {
            rows.entry(row).or_insert_with(|| vec![0; forms.len()])[rank] = count;
        }
    }
    rows
}

/// Lignes où tous les mots se trouvent, avec leurs nombres.
fn rows_with_all(field: &Field, words: &[Vec<String>]) -> BTreeMap<usize, Vec<u32>> {
    let mut words = words.iter().map(|forms| rows_with(field, forms));
    let first = words.next().unwrap_or_default();
    words.fold(first, |mut rows, found| {
        rows.retain(|row, counts| match found.get(row) {
            Some(more) => {
                counts.extend(more);
                true
            }
            None => false,
        });
        rows
    })
}

fn group<'a>(
    loaded: &Loaded,
    sources: &[Source],
    asked_of: impl Fn(&Source) -> &'a Asking<'a>,
    limit: usize,
) -> HitGroup {
    let mut found = Vec::new();
    for source in sources {
        let Some(field) = loaded.fields.get(source.id()) else {
            continue;
        };
        let Asking { words, scale } = asked_of(source);
        for (row, counts) in rows_with_all(field, words) {
            let score = scale.score(&counts, field.words[row]);
            found.push((score, source, field.keys[row]));
        }
    }
    let total = found.len() as u32;
    found.sort_by(|(a, ..), (b, ..)| b.total_cmp(a));
    let best = found.into_iter().take(limit);
    HitGroup {
        total,
        hits: best
            .filter_map(|(_, source, key)| {
                source.hit(loaded, key, &asked_of(source).words.concat())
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

    pub(crate) fn find(&self, query: &str, limit: usize) -> RepositoryResult<SearchResults> {
        let sought = Sought::new(query, self.name);
        if sought.is_empty() {
            return Ok(SearchResults::default());
        }
        self.hope_for_everything()?;
        let catalog = &self.shelves.catalog;
        let books: Vec<Source> = catalog.books.iter().map(Source::Book).collect();
        let hymnals: Vec<Source> = catalog.hymnals.iter().map(Source::Hymnal).collect();
        let churches: Vec<Source> = self.churches().into_iter().map(Source::Church).collect();
        let mut loaded = self.shelves.lock();
        for source in books.iter().chain(&hymnals).chain(&churches) {
            loaded.prepare(source);
        }
        let printed = Asking::new(&loaded.fields, &sought.printed);
        let renamed =
            (sought.said != sought.printed).then(|| Asking::new(&loaded.fields, &sought.said));
        let said = renamed.as_ref().unwrap_or(&printed);
        let asked_of = |source: &Source| {
            if source.is_renamed(self.name) {
                said
            } else {
                &printed
            }
        };
        let find = |sources: &[Source]| group(&loaded, sources, asked_of, limit);
        let shown = |source: &Source| self.shown.iter().any(|id| id == source.id());
        let shown_hymnals: Vec<Source> = hymnals.into_iter().filter(shown).collect();
        let own = self.churches().into_iter().map(Source::Church);
        let own: Vec<Source> = own.filter(shown).collect();
        let mut prayers = find(&own);
        if prayers.total == 0 {
            prayers = find(&churches);
        }
        Ok(SearchResults {
            hymns: find(&shown_hymnals),
            prayers,
            verses: find(&books),
        })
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
