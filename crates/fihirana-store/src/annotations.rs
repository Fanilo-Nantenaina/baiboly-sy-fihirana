use crate::shelf::failure;
use fihirana_core::annotations::{Annotation, AnnotationRepository, MarkColor};
use fihirana_core::quote::VerseId;
use fihirana_core::repository::RepositoryResult;
use rusqlite::{Connection, params};
use std::path::Path;
use std::time::Duration;

const BUSY_TIMEOUT: Duration = Duration::from_secs(5);

const SCHEMA: &str = "
CREATE TABLE IF NOT EXISTS annotations (
    book TEXT NOT NULL, chapter INTEGER NOT NULL, n INTEGER NOT NULL,
    color TEXT, note TEXT, updated INTEGER NOT NULL,
    PRIMARY KEY (book, chapter, n)
);
";

const PRUNE: &str = "DELETE FROM annotations WHERE color IS NULL AND note IS NULL";

pub struct SqliteAnnotations {
    db: Connection,
}

fn color_name(color: MarkColor) -> RepositoryResult<String> {
    match serde_json::to_value(color).map_err(failure)? {
        serde_json::Value::String(name) => Ok(name),
        other => Err(failure(other)),
    }
}

fn color_named(name: Option<String>) -> Option<MarkColor> {
    serde_json::from_value(name?.into()).ok()
}

impl SqliteAnnotations {
    pub fn open(path: &Path) -> rusqlite::Result<Self> {
        Self::with(Connection::open(path)?)
    }

    fn with(db: Connection) -> rusqlite::Result<Self> {
        db.busy_timeout(BUSY_TIMEOUT)?;
        db.execute_batch(SCHEMA)?;
        Ok(Self { db })
    }

    /// `column` est une constante de ce fichier, jamais une saisie.
    fn put(&self, verses: &[VerseId], column: &str, value: Option<&str>) -> rusqlite::Result<()> {
        let tx = self.db.unchecked_transaction()?;
        for verse in verses {
            tx.execute(
                &format!(
                    "INSERT INTO annotations (book, chapter, n, {column}, updated)
                     VALUES (?1, ?2, ?3, ?4, unixepoch())
                     ON CONFLICT (book, chapter, n)
                     DO UPDATE SET {column} = excluded.{column}, updated = excluded.updated"
                ),
                params![verse.book, verse.chapter, verse.n, value],
            )?;
        }
        tx.execute(PRUNE, [])?;
        tx.commit()
    }

    fn load(&self) -> rusqlite::Result<Vec<Annotation>> {
        self.db
            .prepare("SELECT book, chapter, n, color, note, updated FROM annotations")?
            .query_map([], |r| {
                Ok(Annotation {
                    book: r.get(0)?,
                    chapter: r.get(1)?,
                    n: r.get(2)?,
                    color: color_named(r.get(3)?),
                    note: r.get(4)?,
                    updated: r.get(5)?,
                })
            })?
            .collect()
    }
}

impl AnnotationRepository for SqliteAnnotations {
    fn annotations(&self) -> RepositoryResult<Vec<Annotation>> {
        self.load().map_err(failure)
    }

    fn set_color(&self, verses: &[VerseId], color: Option<MarkColor>) -> RepositoryResult<()> {
        let name = color.map(color_name).transpose()?;
        self.put(verses, "color", name.as_deref()).map_err(failure)
    }

    fn set_note(&self, verse: &VerseId, note: &str) -> RepositoryResult<()> {
        let note = Some(note.trim()).filter(|n| !n.is_empty());
        self.put(std::slice::from_ref(verse), "note", note)
            .map_err(failure)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn verse(chapter: u32, n: u32) -> VerseId {
        VerseId {
            book: "JHN".into(),
            chapter,
            n,
        }
    }

    fn repository() -> SqliteAnnotations {
        SqliteAnnotations::with(Connection::open_in_memory().unwrap()).unwrap()
    }

    #[test]
    fn color_and_note_live_side_by_side() {
        let r = repository();
        r.set_color(&[verse(3, 16), verse(3, 17)], Some(MarkColor::Green))
            .unwrap();
        r.set_note(&verse(3, 16), "  Fitiavana \n").unwrap();
        r.set_color(&[verse(3, 16)], Some(MarkColor::Blue)).unwrap();
        let all = r.annotations().unwrap();
        assert_eq!(all.len(), 2);
        let first = all.iter().find(|a| a.n == 16).unwrap();
        assert_eq!(first.color, Some(MarkColor::Blue));
        assert_eq!(first.note.as_deref(), Some("Fitiavana"));
        assert!(first.updated > 0);
    }

    #[test]
    fn empty_annotations_are_removed() {
        let r = repository();
        r.set_color(&[verse(3, 16)], Some(MarkColor::Pink)).unwrap();
        r.set_note(&verse(3, 16), "naoty").unwrap();
        r.set_color(&[verse(3, 16)], None).unwrap();
        assert_eq!(r.annotations().unwrap()[0].color, None);
        r.set_note(&verse(3, 16), " ").unwrap();
        assert!(r.annotations().unwrap().is_empty());
    }

    #[test]
    fn shares_the_file_with_the_shelf() {
        let path = std::env::temp_dir().join(format!("annotations-{}.sqlite", std::process::id()));
        let shelf = crate::SqliteShelf::open(&path).unwrap();
        let annotations = SqliteAnnotations::open(&path).unwrap();
        annotations.set_note(&verse(1, 1), "naoty").unwrap();
        drop((shelf, annotations));
        let reopened = SqliteAnnotations::open(&path).unwrap();
        assert_eq!(reopened.annotations().unwrap().len(), 1);
        drop(reopened);
        std::fs::remove_file(path).unwrap();
    }
}
