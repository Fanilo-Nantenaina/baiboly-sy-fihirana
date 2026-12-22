use fihirana_core::repository::{RepositoryError, RepositoryResult};
use fihirana_core::shelf::{Collection, Entry, Shelf, ShelfRepository};
use rusqlite::{Connection, params};
use std::path::Path;

const HISTORY_LIMIT: u32 = 100;

const SCHEMA: &str = "
CREATE TABLE IF NOT EXISTS favorites (
    query TEXT PRIMARY KEY, label TEXT NOT NULL, detail TEXT, seq INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS history (
    query TEXT PRIMARY KEY, label TEXT NOT NULL, detail TEXT, seq INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS collections (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, entries TEXT NOT NULL
);
";

pub struct SqliteShelf {
    pub(crate) db: Connection,
}

pub(crate) fn failure(e: impl std::fmt::Display) -> RepositoryError {
    RepositoryError(e.to_string())
}

impl SqliteShelf {
    pub fn open(path: &Path) -> rusqlite::Result<Self> {
        Self::with(Connection::open(path)?)
    }

    fn with(db: Connection) -> rusqlite::Result<Self> {
        db.execute_batch(SCHEMA)?;
        Ok(Self { db })
    }

    fn entries(&self, table: &str) -> rusqlite::Result<Vec<Entry>> {
        self.db
            .prepare(&format!(
                "SELECT query, label, detail FROM {table} ORDER BY seq DESC"
            ))?
            .query_map([], |r| {
                Ok(Entry {
                    query: r.get(0)?,
                    label: r.get(1)?,
                    detail: r.get(2)?,
                })
            })?
            .collect()
    }

    fn put_first(&self, table: &str, entry: &Entry) -> rusqlite::Result<usize> {
        self.db.execute(
            &format!(
                "INSERT OR REPLACE INTO {table}
                 VALUES (?1, ?2, ?3, (SELECT COALESCE(MAX(seq), 0) + 1 FROM {table}))"
            ),
            params![entry.query, entry.label, entry.detail],
        )
    }

    fn collections(&self) -> RepositoryResult<Vec<Collection>> {
        let rows = self
            .db
            .prepare("SELECT id, name, entries FROM collections ORDER BY id DESC")
            .map_err(failure)?
            .query_map([], |r| Ok((r.get(0)?, r.get(1)?, r.get::<_, String>(2)?)))
            .map_err(failure)?
            .collect::<Result<Vec<_>, _>>()
            .map_err(failure)?;
        rows.into_iter()
            .map(|(id, name, json)| {
                Ok(Collection {
                    id,
                    name,
                    entries: serde_json::from_str(&json).map_err(failure)?,
                })
            })
            .collect()
    }
}

impl ShelfRepository for SqliteShelf {
    fn shelf(&self) -> RepositoryResult<Shelf> {
        Ok(Shelf {
            favorites: self.entries("favorites").map_err(failure)?,
            history: self.entries("history").map_err(failure)?,
            collections: self.collections()?,
        })
    }

    fn set_favorite(&self, entry: &Entry, favorite: bool) -> RepositoryResult<()> {
        if favorite {
            self.put_first("favorites", entry)
        } else {
            self.db
                .execute("DELETE FROM favorites WHERE query = ?1", [&entry.query])
        }
        .map(drop)
        .map_err(failure)
    }

    fn record(&self, entry: &Entry) -> RepositoryResult<()> {
        self.put_first("history", entry).map_err(failure)?;
        self.db
            .execute(
                "DELETE FROM history WHERE query NOT IN
                 (SELECT query FROM history ORDER BY seq DESC LIMIT ?1)",
                [HISTORY_LIMIT],
            )
            .map(drop)
            .map_err(failure)
    }

    fn clear_history(&self) -> RepositoryResult<()> {
        self.db
            .execute("DELETE FROM history", [])
            .map(drop)
            .map_err(failure)
    }

    fn create_collection(&self, name: &str, entries: &[Entry]) -> RepositoryResult<i64> {
        let json = serde_json::to_string(entries).map_err(failure)?;
        self.db
            .execute(
                "INSERT INTO collections (name, entries) VALUES (?1, ?2)",
                params![name, json],
            )
            .map_err(failure)?;
        Ok(self.db.last_insert_rowid())
    }

    fn save_collection(&self, collection: &Collection) -> RepositoryResult<()> {
        let json = serde_json::to_string(&collection.entries).map_err(failure)?;
        self.db
            .execute(
                "UPDATE collections SET name = ?2, entries = ?3 WHERE id = ?1",
                params![collection.id, collection.name, json],
            )
            .map(drop)
            .map_err(failure)
    }

    fn delete_collection(&self, id: i64) -> RepositoryResult<()> {
        self.db
            .execute("DELETE FROM collections WHERE id = ?1", [id])
            .map(drop)
            .map_err(failure)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    fn entry(query: &str) -> Entry {
        Entry {
            query: query.into(),
            label: query.to_uppercase(),
            detail: None,
        }
    }

    fn shelf() -> SqliteShelf {
        SqliteShelf::with(Connection::open_in_memory().unwrap()).unwrap()
    }

    fn queries(entries: &[Entry]) -> Vec<&str> {
        entries.iter().map(|e| e.query.as_str()).collect()
    }

    #[test]
    fn history_moves_reopened_entries_to_the_top() {
        let s = shelf();
        for q in ["ffpm 1", "ffpm 2", "ffpm 1"] {
            s.record(&entry(q)).unwrap();
        }
        assert_eq!(queries(&s.shelf().unwrap().history), ["ffpm 1", "ffpm 2"]);
        for n in 0..150 {
            s.record(&entry(&format!("ffpm {n}"))).unwrap();
        }
        let history = s.shelf().unwrap().history;
        assert_eq!(history.len(), HISTORY_LIMIT as usize);
        assert_eq!(history[0].query, "ffpm 149");
        s.clear_history().unwrap();
        assert!(s.shelf().unwrap().history.is_empty());
    }

    #[test]
    fn favorites_toggle() {
        let s = shelf();
        s.set_favorite(&entry("Jaona 3"), true).unwrap();
        s.set_favorite(&entry("ffpm 7"), true).unwrap();
        s.set_favorite(&entry("Jaona 3"), false).unwrap();
        assert_eq!(queries(&s.shelf().unwrap().favorites), ["ffpm 7"]);
    }

    #[test]
    fn collections_keep_their_order() {
        let s = shelf();
        let id = s
            .create_collection("Alahady", &[entry("ffpm 2"), entry("ffpm 1")])
            .unwrap();
        let mut saved = s.shelf().unwrap().collections.remove(0);
        assert_eq!(queries(&saved.entries), ["ffpm 2", "ffpm 1"]);
        saved.entries.reverse();
        saved.name = "Noely".into();
        s.save_collection(&saved).unwrap();
        assert_eq!(s.shelf().unwrap().collections, [saved]);
        s.delete_collection(id).unwrap();
        assert!(s.shelf().unwrap().collections.is_empty());
    }
}
