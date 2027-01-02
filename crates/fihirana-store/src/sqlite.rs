use fihirana_core::failure::Failure;
use fihirana_core::model::{
    Book, Hit, HitGroup, Hymn, HymnSummary, Hymnal, Passage, PassageVerse, SearchResults, Stanza,
    Verse,
};
use fihirana_core::naming::{bible_spellings, spellings};
use fihirana_core::plan::ChapterSize;
use fihirana_core::prayers::{self, PrayerGroup};
use fihirana_core::reference::{BookIndex, Range};
use fihirana_core::repository::{ContentRepository, HymnNeighbors, RepositoryResult, SourceChoice};
use fihirana_core::text::asked;
use rusqlite::{Connection, OpenFlags, OptionalExtension, Row, ToSql, named_params, params};
use std::path::Path;

/// Recueils et Église proposés ; la table reste en mémoire, la base du contenu n’est jamais écrite.
const EVERY_HYMNAL: &str = "
PRAGMA temp_store = MEMORY;
CREATE TEMP TABLE shown (id TEXT PRIMARY KEY);
INSERT INTO shown SELECT id FROM hymnals;
";

pub struct SqliteRepository {
    pub(crate) db: Connection,
    books: Vec<Book>,
    index: BookIndex,
}

fn json<T: serde::de::DeserializeOwned>(s: Option<String>) -> rusqlite::Result<Option<T>> {
    s.map(|s| {
        serde_json::from_str(&s).map_err(|e| {
            rusqlite::Error::FromSqlConversionFailure(0, rusqlite::types::Type::Text, Box::new(e))
        })
    })
    .transpose()
}

impl SqliteRepository {
    pub fn open(path: &Path) -> rusqlite::Result<Self> {
        let db = Connection::open_with_flags(
            path,
            OpenFlags::SQLITE_OPEN_READ_ONLY | OpenFlags::SQLITE_OPEN_NO_MUTEX,
        )?;
        Self::with(db)
    }

    pub fn with(db: Connection) -> rusqlite::Result<Self> {
        let books = db
            .prepare("SELECT id, ord, testament, name, title, abbrev, aliases, chapters FROM books ORDER BY ord")?
            .query_map([], |r| {
                Ok(Book {
                    id: r.get(0)?,
                    order: r.get(1)?,
                    testament: r.get(2)?,
                    name: r.get(3)?,
                    title: r.get(4)?,
                    abbrev: r.get(5)?,
                    aliases: json(r.get(6)?)?.unwrap_or_default(),
                    chapters: r.get(7)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        let index = BookIndex::new(&books);
        db.execute_batch(EVERY_HYMNAL)?;
        Ok(Self { db, books, index })
    }
}

/// Un résultat vient de la Baiboly, d’un recueil ou d’une Église proposés, dont le nom ouvre sa cible.
const SHOWN: &str =
    "(kind = 'verse' OR substr(target, 1, instr(target, ' ') - 1) IN (SELECT id FROM shown))";
const ANYWHERE: &str = "TRUE";

/// Versets d’une plage ; les chapitres sont dits à part pour que l’index y mène.
pub(crate) const IN_RANGE: &str = "book = :book AND chapter BETWEEN :from AND :to
     AND (chapter, verse) BETWEEN (:from, :first) AND (:to, :last)";

pub(crate) fn within<R>(range: &Range, ask: impl FnOnce(&[(&str, &dyn ToSql)]) -> R) -> R {
    let bounds = range.bounds();
    let ((from, first), (to, last)) = (*bounds.start(), *bounds.end());
    ask(named_params! {
        ":book": range.book, ":from": from, ":first": first, ":to": to, ":last": last,
    })
}

fn hymnal_at(r: &Row<'_>, from: usize) -> rusqlite::Result<Hymnal> {
    Ok(Hymnal {
        id: r.get(from)?,
        name: r.get(from + 1)?,
        abbrev: r.get(from + 2)?,
        paged: r.get(from + 3)?,
    })
}

/// Ce que lit `summary`, d’un recueil donné.
const SUMMARIES: &str =
    "SELECT h.number, h.first_line, h.author, h.section, l.id, l.name, l.abbrev, l.paged
     FROM hymns h JOIN hymnals l ON l.id = h.hymnal WHERE h.hymnal = ?1";

fn summary(r: &Row<'_>) -> rusqlite::Result<HymnSummary> {
    let number = r.get(0)?;
    Ok(HymnSummary {
        number,
        mark: hymnal_at(r, 4)?.mark(number),
        first_line: r.get(1)?,
        author: r.get(2)?,
        section: json(r.get(3)?)?,
    })
}

fn passage_verse(r: &Row<'_>) -> rusqlite::Result<PassageVerse> {
    Ok(PassageVerse {
        chapter: r.get(0)?,
        verse: Verse {
            n: r.get(1)?,
            text: r.get(2)?,
            heading: r.get(3)?,
            notes: json(r.get(4)?)?.unwrap_or_default(),
            breaks: json(r.get(5)?)?.unwrap_or_default(),
        },
        links: Vec::new(),
    })
}

/// Tous les mots, chacun sous une de ses formes, dans la langue de FTS5.
fn matching(words: Vec<Vec<String>>) -> String {
    let either = |starts: Vec<String>| {
        let starts: Vec<String> = starts.iter().map(|t| format!("\"{t}\"*")).collect();
        format!("({})", starts.join(" OR "))
    };
    let words: Vec<String> = words.into_iter().map(either).collect();
    words.join(" AND ")
}

pub(crate) fn failure(e: rusqlite::Error) -> Failure {
    Failure::content(e)
}

impl SqliteRepository {
    fn load_hymnals(&self) -> rusqlite::Result<Vec<Hymnal>> {
        self.db
            .prepare(
                "SELECT id, name, abbrev, paged FROM hymnals
                 WHERE id IN (SELECT id FROM shown) ORDER BY ord",
            )?
            .query_map([], |r| hymnal_at(r, 0))?
            .collect()
    }

    fn load_hymn_index(&self, hymnal: &str) -> rusqlite::Result<Vec<HymnSummary>> {
        self.db
            .prepare(&format!("{SUMMARIES} ORDER BY h.number"))?
            .query_map([hymnal], summary)?
            .collect()
    }

    fn load_hymn(&self, hymnal: &str, number: u32) -> rusqlite::Result<Option<Hymn>> {
        self.db
            .query_row(
                "SELECT l.id, l.name, l.abbrev, l.paged, h.number, h.title, h.subtitle, h.note,
                        h.first_line, h.stanzas, h.refrain, h.section, h.refrain_first
                 FROM hymns h JOIN hymnals l ON l.id = h.hymnal WHERE h.hymnal = ?1 AND h.number = ?2",
                params![hymnal, number],
                |r| {
                    let hymnal = hymnal_at(r, 0)?;
                    let number = r.get(4)?;
                    Ok(Hymn {
                        mark: hymnal.mark(number),
                        hymnal: hymnal.id,
                        hymnal_name: hymnal.name,
                        number,
                        title: r.get(5)?,
                        subtitle: r.get(6)?,
                        note: r.get(7)?,
                        first_line: r.get(8)?,
                        stanzas: json::<Vec<Stanza>>(r.get(9)?)?.unwrap_or_default(),
                        refrain: json(r.get(10)?)?,
                        section: json(r.get(11)?)?,
                        refrain_first: r.get(12)?,
                    })
                },
            )
            .optional()
    }

    fn load_passage(&self, range: &Range) -> rusqlite::Result<Option<Passage>> {
        let Some(book) = self.books.iter().find(|b| b.id == range.book) else {
            return Ok(None);
        };
        let mut asked = self.db.prepare_cached(&format!(
            "SELECT chapter, verse, text, heading, notes, breaks FROM verses
             WHERE {IN_RANGE} ORDER BY chapter, verse"
        ))?;
        let verses: rusqlite::Result<_> = within(range, |bounds| {
            asked.query_map(bounds, passage_verse)?.collect()
        });
        Ok(Passage::found(book, range, verses?))
    }

    fn has_verses(&self, range: &Range) -> rusqlite::Result<bool> {
        let mut asked = self
            .db
            .prepare_cached(&format!("SELECT 1 FROM verses WHERE {IN_RANGE}"))?;
        within(range, |bounds| asked.exists(bounds))
    }

    fn load_chapter_sizes(&self) -> rusqlite::Result<Vec<ChapterSize>> {
        self.db
            .prepare(
                "SELECT v.book, v.chapter, COUNT(*) FROM verses v JOIN books b ON b.id = v.book
                 GROUP BY v.book, v.chapter ORDER BY b.ord, v.chapter",
            )?
            .query_map([], |r| {
                Ok(ChapterSize {
                    book: r.get(0)?,
                    chapter: r.get(1)?,
                    verses: r.get(2)?,
                })
            })?
            .collect()
    }

    fn load_neighbors(&self, hymnal: &str, number: u32) -> rusqlite::Result<HymnNeighbors> {
        let find = |condition: &str| {
            self.db
                .query_row(
                    &format!("{SUMMARIES} AND h.number {condition} LIMIT 1"),
                    params![hymnal, number],
                    summary,
                )
                .optional()
        };
        Ok((
            find("< ?2 ORDER BY h.number DESC")?,
            find("> ?2 ORDER BY h.number")?,
        ))
    }

    fn load_hits(
        &self,
        terms: &str,
        kind: &str,
        within: &str,
        limit: u32,
    ) -> rusqlite::Result<HitGroup> {
        let total = self.db.query_row(
            &format!(
                "SELECT COUNT(*) FROM search WHERE search MATCH ?1 AND kind = ?2 AND {within}"
            ),
            params![terms, kind],
            |r| r.get(0),
        )?;
        let hits = self
            .db
            .prepare(&format!(
                "SELECT target, label, snippet(search, 3, char(2), char(3), '…', 14)
                     FROM search WHERE search MATCH ?1 AND kind = ?2 AND {within}
                     ORDER BY rank LIMIT ?3"
            ))?
            .query_map(params![terms, kind, limit], |r| {
                Ok(Hit {
                    target: r.get(0)?,
                    label: r.get(1)?,
                    snippet: r.get(2)?,
                })
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(HitGroup { total, hits })
    }

    fn load_search(&self, query: &str, limit: u32) -> rusqlite::Result<SearchResults> {
        let terms = matching(asked(query, spellings));
        if terms.is_empty() {
            return Ok(SearchResults::default());
        }
        let in_bible = matching(asked(query, bible_spellings));
        let mut prayers = self.load_hits(&terms, "prayer", SHOWN, limit)?;
        if prayers.total == 0 {
            prayers = self.load_hits(&terms, "prayer", ANYWHERE, limit)?;
        }
        Ok(SearchResults {
            hymns: self.load_hits(&terms, "hymn", SHOWN, limit)?,
            prayers,
            verses: self.load_hits(&in_bible, "verse", SHOWN, limit)?,
        })
    }

    fn restrict(&self, sources: &[String]) -> rusqlite::Result<()> {
        self.db.execute("DELETE FROM shown", [])?;
        let mut show = self.db.prepare("INSERT OR IGNORE INTO shown VALUES (?1)")?;
        for id in sources {
            show.execute([id])?;
        }
        Ok(())
    }

    fn load_document(&self, id: &str) -> rusqlite::Result<Option<String>> {
        self.db
            .query_row("SELECT json FROM documents WHERE id = ?1", [id], |r| {
                r.get(0)
            })
            .optional()
    }

    fn load_prayers(&self, church: &str) -> rusqlite::Result<Vec<PrayerGroup>> {
        let book = self.load_document(&prayers::document(church))?;
        Ok(json(book)?.unwrap_or_default())
    }
}

impl SourceChoice for SqliteRepository {
    fn show_only(&mut self, sources: &[String]) -> RepositoryResult<()> {
        self.restrict(sources).map_err(failure)
    }
}

impl ContentRepository for SqliteRepository {
    fn books(&self) -> &[Book] {
        &self.books
    }

    fn book_index(&self) -> &BookIndex {
        &self.index
    }

    fn hymnals(&self) -> RepositoryResult<Vec<Hymnal>> {
        self.load_hymnals().map_err(failure)
    }

    fn hymn_index(&self, hymnal: &str) -> RepositoryResult<Vec<HymnSummary>> {
        self.load_hymn_index(hymnal).map_err(failure)
    }

    fn hymn(&self, hymnal: &str, number: u32) -> RepositoryResult<Option<Hymn>> {
        self.load_hymn(hymnal, number).map_err(failure)
    }

    fn hymn_neighbors(&self, hymnal: &str, number: u32) -> RepositoryResult<HymnNeighbors> {
        self.load_neighbors(hymnal, number).map_err(failure)
    }

    fn chapter_sizes(&self) -> RepositoryResult<Vec<ChapterSize>> {
        self.load_chapter_sizes().map_err(failure)
    }

    fn passage(&self, range: &Range) -> RepositoryResult<Option<Passage>> {
        self.load_passage(range).map_err(failure)
    }

    fn holds(&self, range: &Range) -> bool {
        self.has_verses(range).unwrap_or(false)
    }

    fn search(&self, query: &str, limit: u32) -> RepositoryResult<SearchResults> {
        self.load_search(query, limit).map_err(failure)
    }

    fn prayers(&self, church: &str) -> RepositoryResult<Vec<PrayerGroup>> {
        self.load_prayers(church).map_err(failure)
    }

    fn document(&self, id: &str) -> RepositoryResult<Option<String>> {
        self.load_document(id).map_err(failure)
    }
}
