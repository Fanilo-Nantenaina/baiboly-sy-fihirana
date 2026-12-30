use crate::user::{self, failure};
use fihirana_core::annotations::{Annotation, AnnotationRepository, MarkColor};
use fihirana_core::quote::VerseId;
use fihirana_core::repository::RepositoryResult;
use rusqlite::{Connection, params};
use std::path::Path;

const PRUNE: &str = "DELETE FROM annotations WHERE color IS NULL AND note IS NULL";

pub struct SqliteAnnotations {
    pub(crate) db: Connection,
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
        Ok(Self {
            db: user::open(path)?,
        })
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
}

pub(crate) fn load(db: &Connection) -> rusqlite::Result<Vec<Annotation>> {
    db.prepare("SELECT book, chapter, n, color, note, updated FROM annotations")?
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

pub(crate) fn replace(db: &Connection, annotations: &[Annotation]) -> RepositoryResult<()> {
    db.execute("DELETE FROM annotations", []).map_err(failure)?;
    for mark in annotations {
        let color = mark.color.map(color_name).transpose()?;
        db.execute(
            "INSERT INTO annotations (book, chapter, n, color, note, updated)
             VALUES (?1, ?2, ?3, ?4, ?5, ?6)",
            params![
                mark.book,
                mark.chapter,
                mark.n,
                color,
                mark.note,
                mark.updated
            ],
        )
        .map_err(failure)?;
    }
    Ok(())
}

impl AnnotationRepository for SqliteAnnotations {
    fn annotations(&self) -> RepositoryResult<Vec<Annotation>> {
        load(&self.db).map_err(failure)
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

    #[test]
    fn keeps_what_every_annotation_keeps() {
        fihirana_contract::annotations(|| SqliteAnnotations {
            db: user::prepared(Connection::open_in_memory().unwrap()).unwrap(),
        });
    }

    #[test]
    fn shares_the_file_with_the_shelf() {
        let path = std::env::temp_dir().join(format!("annotations-{}.sqlite", std::process::id()));
        let shelf = crate::SqliteShelf::open(&path).unwrap();
        let annotations = SqliteAnnotations::open(&path).unwrap();
        let verse = VerseId {
            book: "JHN".into(),
            chapter: 1,
            n: 1,
        };
        annotations.set_note(&verse, "naoty").unwrap();
        drop((shelf, annotations));
        let reopened = SqliteAnnotations::open(&path).unwrap();
        assert_eq!(reopened.annotations().unwrap().len(), 1);
        drop(reopened);
        std::fs::remove_file(path).unwrap();
    }
}
