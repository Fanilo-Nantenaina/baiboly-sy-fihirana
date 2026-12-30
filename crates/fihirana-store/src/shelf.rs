use crate::user::{self, failure};
use fihirana_core::repository::RepositoryResult;
use fihirana_core::shelf::{Collection, Entry, Shelf, ShelfRepository};
use rusqlite::{Connection, params};
use std::path::Path;

const HISTORY_LIMIT: u32 = 100;

pub struct SqliteShelf {
    pub(crate) db: Connection,
}

fn put_first(db: &Connection, table: &str, entry: &Entry) -> rusqlite::Result<usize> {
    db.execute(
        &format!(
            "INSERT OR REPLACE INTO {table} (query, label, detail, seq)
             VALUES (?1, ?2, ?3, (SELECT COALESCE(MAX(seq), 0) + 1 FROM {table}))"
        ),
        params![entry.query, entry.label, entry.detail],
    )
}

pub(crate) fn replace(db: &Connection, shelf: &Shelf) -> RepositoryResult<()> {
    for (table, entries) in [("favorites", &shelf.favorites), ("history", &shelf.history)] {
        db.execute(&format!("DELETE FROM {table}"), [])
            .map_err(failure)?;
        for entry in entries.iter().rev() {
            put_first(db, table, entry).map_err(failure)?;
        }
    }
    db.execute("DELETE FROM collections", []).map_err(failure)?;
    for Collection { id, name, entries } in &shelf.collections {
        let json = serde_json::to_string(entries).map_err(failure)?;
        db.execute(
            "INSERT INTO collections (id, name, entries) VALUES (?1, ?2, ?3)",
            params![id, name, json],
        )
        .map_err(failure)?;
    }
    Ok(())
}

impl SqliteShelf {
    pub fn open(path: &Path) -> rusqlite::Result<Self> {
        Ok(Self {
            db: user::open(path)?,
        })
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
            put_first(&self.db, "favorites", entry)
        } else {
            self.db
                .execute("DELETE FROM favorites WHERE query = ?1", [&entry.query])
        }
        .map(drop)
        .map_err(failure)
    }

    fn record(&self, entry: &Entry) -> RepositoryResult<()> {
        put_first(&self.db, "history", entry).map_err(failure)?;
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

    #[test]
    fn keeps_what_every_shelf_keeps() {
        fihirana_contract::shelf(|| SqliteShelf {
            db: user::prepared(Connection::open_in_memory().unwrap()).unwrap(),
        });
    }
}
