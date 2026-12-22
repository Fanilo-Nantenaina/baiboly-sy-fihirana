use crate::shelf::failure;
use fihirana_core::calendar::Date;
use fihirana_core::repository::{RepositoryResult, Update, UpdateRepository};
use rusqlite::{Connection, OptionalExtension, params};
use std::path::Path;

const SCHEMA: &str = "
CREATE TABLE IF NOT EXISTS updates (id TEXT PRIMARY KEY, json TEXT NOT NULL, checked TEXT NOT NULL);
";

/// Ce que l’app a lu en ligne depuis son installation.
pub struct SqliteUpdates {
    db: Connection,
}

impl SqliteUpdates {
    pub fn open(path: &Path) -> rusqlite::Result<Self> {
        Self::with(Connection::open(path)?)
    }

    fn with(db: Connection) -> rusqlite::Result<Self> {
        db.execute_batch(SCHEMA)?;
        Ok(Self { db })
    }
}

impl UpdateRepository for SqliteUpdates {
    fn update(&self, id: &str) -> RepositoryResult<Option<Update>> {
        let found: Option<(String, String)> = self
            .db
            .query_row(
                "SELECT json, checked FROM updates WHERE id = ?1",
                [id],
                |r| Ok((r.get(0)?, r.get(1)?)),
            )
            .optional()
            .map_err(failure)?;
        found
            .map(|(json, checked)| {
                let checked: Date = serde_json::from_str(&checked).map_err(failure)?;
                Ok(Update { json, checked })
            })
            .transpose()
    }

    fn save_update(&self, id: &str, Update { json, checked }: &Update) -> RepositoryResult<()> {
        let checked = serde_json::to_string(checked).map_err(failure)?;
        self.db
            .execute(
                "INSERT INTO updates VALUES (?1, ?2, ?3)
                 ON CONFLICT (id) DO UPDATE SET json = excluded.json, checked = excluded.checked",
                params![id, json, checked],
            )
            .map(|_| ())
            .map_err(failure)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_the_last_update() {
        let updates = SqliteUpdates::with(Connection::open_in_memory().unwrap()).unwrap();
        assert_eq!(updates.update("a").unwrap(), None);
        for day in [1, 2] {
            let update = Update {
                json: format!("[{day}]"),
                checked: Date::new(2027, 1, day),
            };
            updates.save_update("a", &update).unwrap();
            assert_eq!(updates.update("a").unwrap(), Some(update));
        }
    }
}
