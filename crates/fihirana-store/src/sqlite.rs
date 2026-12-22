use fihirana_core::model::{
    Book, Hit, HitGroup, Hymn, HymnSummary, Hymnal, Passage, PassageVerse, SearchResults, Stanza,
    Verse,
};
use fihirana_core::plan::ChapterSize;
use fihirana_core::reference::{BookIndex, Range};
use fihirana_core::repository::{
    ContentRepository, HymnNeighbors, RepositoryError, RepositoryResult,
};
use fihirana_core::text::fold;
use rusqlite::{Connection, OpenFlags, OptionalExtension, Row, params};
use std::path::Path;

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
        Ok(Self { db, books, index })
    }
}

/// Bornes d’une plage, un verset valant `chapitre * 1000 + verset`.
pub(crate) fn verse_bounds(range: &Range) -> (u32, u32) {
    (
        range.from.0 * 1000 + range.from.1.unwrap_or(0),
        range.to.0 * 1000 + range.to.1.unwrap_or(999),
    )
}

fn summary(r: &Row<'_>) -> rusqlite::Result<HymnSummary> {
    Ok(HymnSummary {
        number: r.get(0)?,
        first_line: r.get(1)?,
        section: json(r.get(2)?)?,
    })
}

pub(crate) fn failure(e: rusqlite::Error) -> RepositoryError {
    RepositoryError(e.to_string())
}

impl SqliteRepository {
    fn load_hymnals(&self) -> rusqlite::Result<Vec<Hymnal>> {
        self.db
            .prepare("SELECT id, name, abbrev FROM hymnals ORDER BY ord")?
            .query_map([], |r| {
                Ok(Hymnal {
                    id: r.get(0)?,
                    name: r.get(1)?,
                    abbrev: r.get(2)?,
                })
            })?
            .collect()
    }

    fn load_hymn_index(&self, hymnal: &str) -> rusqlite::Result<Vec<HymnSummary>> {
        self.db
            .prepare(
                "SELECT number, first_line, section FROM hymns WHERE hymnal = ?1 ORDER BY number",
            )?
            .query_map([hymnal], summary)?
            .collect()
    }

    fn load_hymn(&self, hymnal: &str, number: u32) -> rusqlite::Result<Option<Hymn>> {
        self.db
            .query_row(
                "SELECT h.hymnal, l.name, h.number, h.title, h.subtitle, h.note, h.first_line, h.stanzas, h.refrain,
                        h.section
                 FROM hymns h JOIN hymnals l ON l.id = h.hymnal WHERE h.hymnal = ?1 AND h.number = ?2",
                params![hymnal, number],
                |r| {
                    Ok(Hymn {
                        hymnal: r.get(0)?,
                        hymnal_name: r.get(1)?,
                        number: r.get(2)?,
                        title: r.get(3)?,
                        subtitle: r.get(4)?,
                        note: r.get(5)?,
                        first_line: r.get(6)?,
                        stanzas: json::<Vec<Stanza>>(r.get(7)?)?.unwrap_or_default(),
                        refrain: json(r.get(8)?)?,
                        section: json(r.get(9)?)?,
                    })
                },
            )
            .optional()
    }

    fn load_passage(&self, range: &Range) -> rusqlite::Result<Option<Passage>> {
        let Some(book) = self.books.iter().find(|b| b.id == range.book) else {
            return Ok(None);
        };
        let (from, to) = verse_bounds(range);
        let verses = self
            .db
            .prepare(
                "SELECT chapter, verse, text, heading, notes, breaks FROM verses
                 WHERE book = ?1 AND chapter * 1000 + verse BETWEEN ?2 AND ?3 ORDER BY chapter, verse",
            )?
            .query_map(params![range.book, from, to], |r| {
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
            })?
            .collect::<Result<Vec<_>, _>>()?;
        if verses.is_empty() {
            return Ok(None);
        }
        Ok(Some(Passage {
            book: book.id.clone(),
            book_name: book.name.clone(),
            label: range.label(&book.name),
            chapter: range.from.0,
            verses,
        }))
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
                    &format!(
                        "SELECT number, first_line, section FROM hymns
                         WHERE hymnal = ?1 AND number {condition} LIMIT 1"
                    ),
                    params![hymnal, number],
                    summary,
                )
                .optional()
        };
        Ok((
            find("< ?2 ORDER BY number DESC")?,
            find("> ?2 ORDER BY number")?,
        ))
    }

    fn load_hits(&self, terms: &str, kind: &str, limit: u32) -> rusqlite::Result<HitGroup> {
        let total = self.db.query_row(
            "SELECT COUNT(*) FROM search WHERE search MATCH ?1 AND kind = ?2",
            params![terms, kind],
            |r| r.get(0),
        )?;
        let hits = self
            .db
            .prepare(
                "SELECT target, label, snippet(search, 3, char(2), char(3), '…', 14)
                 FROM search WHERE search MATCH ?1 AND kind = ?2 ORDER BY rank LIMIT ?3",
            )?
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
        let terms: Vec<String> = fold(query)
            .split(' ')
            .filter(|t| !t.is_empty())
            .map(|t| format!("\"{t}\"*"))
            .collect();
        if terms.is_empty() {
            return Ok(SearchResults::default());
        }
        let terms = terms.join(" ");
        Ok(SearchResults {
            hymns: self.load_hits(&terms, "hymn", limit)?,
            verses: self.load_hits(&terms, "verse", limit)?,
        })
    }

    fn load_document(&self, id: &str) -> rusqlite::Result<Option<String>> {
        self.db
            .query_row("SELECT json FROM documents WHERE id = ?1", [id], |r| {
                r.get(0)
            })
            .optional()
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

    fn search(&self, query: &str, limit: u32) -> RepositoryResult<SearchResults> {
        self.load_search(query, limit).map_err(failure)
    }

    fn document(&self, id: &str) -> RepositoryResult<Option<String>> {
        self.load_document(id).map_err(failure)
    }
}
