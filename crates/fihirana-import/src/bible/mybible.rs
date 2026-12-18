//! Lecture d'un module MyBible (SQLite : tables `books` et `verses`).

use rusqlite::Connection;
use std::collections::BTreeMap;
use std::path::Path;

/// Chapitre brut : numéro de verset → texte source.
pub type RawChapter = BTreeMap<u32, String>;

pub struct RawBook {
    pub number: u32,
    pub long_name: String,
    pub chapters: BTreeMap<u32, RawChapter>,
}

pub fn read(path: &Path) -> rusqlite::Result<Vec<RawBook>> {
    let db = Connection::open(path)?;
    let mut books: Vec<RawBook> = db
        .prepare("SELECT book_number, long_name FROM books ORDER BY book_number")?
        .query_map([], |r| {
            Ok(RawBook {
                number: r.get(0)?,
                long_name: r.get(1)?,
                chapters: BTreeMap::new(),
            })
        })?
        .collect::<Result<_, _>>()?;
    let mut stmt = db.prepare("SELECT book_number, chapter, verse, text FROM verses")?;
    let rows = stmt.query_map([], |r| {
        Ok((
            r.get::<_, u32>(0)?,
            r.get::<_, u32>(1)?,
            r.get::<_, u32>(2)?,
            r.get::<_, String>(3)?,
        ))
    })?;
    for row in rows {
        let (b, c, v, t) = row?;
        if let Some(book) = books.iter_mut().find(|x| x.number == b) {
            book.chapters.entry(c).or_default().insert(v, t);
        }
    }
    Ok(books)
}
