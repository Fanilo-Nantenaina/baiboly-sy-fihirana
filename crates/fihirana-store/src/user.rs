//! Base des données du lecteur : une connexion par service, une seule suite de migrations.

use fihirana_core::failure::Failure;
use rusqlite::{Connection, TransactionBehavior};
use std::path::Path;
use std::time::Duration;

const BUSY_TIMEOUT: Duration = Duration::from_secs(5);
const VERSION: &str = "user_version";

/// On en ajoute à la fin, on n’en modifie aucune : les téléphones ont déjà joué les précédentes.
/// L’app revient à sa version d’avant quand la nouvelle ne démarre pas : une migration n’ajoute donc que
/// des tables ou des colonnes facultatives, et ne renomme ni ne retire rien. Pour la même raison, chaque
/// écriture nomme ses colonnes.
const MIGRATIONS: [&str; 1] = ["
CREATE TABLE IF NOT EXISTS favorites (
    query TEXT PRIMARY KEY, label TEXT NOT NULL, detail TEXT, seq INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS history (
    query TEXT PRIMARY KEY, label TEXT NOT NULL, detail TEXT, seq INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS collections (
    id INTEGER PRIMARY KEY, name TEXT NOT NULL, entries TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS plans (
    id INTEGER PRIMARY KEY, title TEXT NOT NULL, started TEXT NOT NULL, steps TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS plan_done (
    plan INTEGER NOT NULL, step INTEGER NOT NULL, day TEXT NOT NULL, PRIMARY KEY (plan, step)
);
CREATE TABLE IF NOT EXISTS annotations (
    book TEXT NOT NULL, chapter INTEGER NOT NULL, n INTEGER NOT NULL,
    color TEXT, note TEXT, updated INTEGER NOT NULL,
    PRIMARY KEY (book, chapter, n)
);
CREATE TABLE IF NOT EXISTS updates (
    id TEXT PRIMARY KEY, json TEXT NOT NULL, checked TEXT NOT NULL
);
"];

pub(crate) fn failure(e: impl std::fmt::Display) -> Failure {
    Failure::storage(e)
}

pub(crate) fn open(path: &Path) -> rusqlite::Result<Connection> {
    prepared(Connection::open(path)?)
}

pub(crate) fn prepared(mut db: Connection) -> rusqlite::Result<Connection> {
    db.busy_timeout(BUSY_TIMEOUT)?;
    migrate(&mut db, &MIGRATIONS)?;
    Ok(db)
}

fn version(db: &Connection) -> rusqlite::Result<usize> {
    db.pragma_query_value(None, VERSION, |row| row.get(0))
}

/// Une base plus récente que l’app s’ouvre telle quelle.
fn migrate(db: &mut Connection, migrations: &[&str]) -> rusqlite::Result<()> {
    if version(db)? >= migrations.len() {
        return Ok(());
    }
    let change = db.transaction_with_behavior(TransactionBehavior::Immediate)?;
    let played = version(&change)?;
    for (rank, sql) in migrations.iter().enumerate().skip(played) {
        change.execute_batch(sql)?;
        change.pragma_update(None, VERSION, rank + 1)?;
    }
    change.commit()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::{SqliteAnnotations, SqlitePlans, SqliteShelf, SqliteUpdates};
    use fihirana_core::calendar::Date;
    use fihirana_core::repository::{Update, UpdateRepository};

    const ADDITION: &str = "ALTER TABLE collections ADD COLUMN color TEXT";

    fn memory() -> Connection {
        Connection::open_in_memory().unwrap()
    }

    fn names(db: &Connection) -> Vec<String> {
        let mut query = db.prepare("SELECT name FROM collections").unwrap();
        let names = query.query_map([], |row| row.get(0)).unwrap();
        names.map(Result::unwrap).collect()
    }

    #[test]
    fn a_base_from_before_the_versions_keeps_its_data() {
        let db = memory();
        db.execute_batch(
            "CREATE TABLE collections (id INTEGER PRIMARY KEY, name TEXT NOT NULL, entries TEXT NOT NULL);
             INSERT INTO collections VALUES (1, 'Alahady', '[]');",
        )
        .unwrap();
        let mut db = prepared(db).unwrap();
        assert_eq!(version(&db).unwrap(), MIGRATIONS.len());
        migrate(&mut db, &[MIGRATIONS[0], ADDITION]).unwrap();
        assert_eq!(version(&db).unwrap(), 2);
        assert_eq!(names(&db), ["Alahady"]);
    }

    /// Chaque table avec une colonne de plus, comme après une version suivante de l’app.
    fn later() -> Connection {
        let mut db = prepared(memory()).unwrap();
        let tables: Vec<String> = {
            let sql = "SELECT name FROM sqlite_master WHERE type = 'table'";
            let mut query = db.prepare(sql).unwrap();
            let names = query.query_map([], |row| row.get(0)).unwrap();
            names.map(Result::unwrap).collect()
        };
        let added = |table: String| format!("ALTER TABLE {table} ADD COLUMN later TEXT;");
        let addition: String = tables.into_iter().map(added).collect();
        migrate(&mut db, &[MIGRATIONS[0], &addition]).unwrap();
        db
    }

    #[test]
    fn the_previous_version_of_the_app_still_works_on_a_later_base() {
        let open = || prepared(later()).unwrap();
        assert_eq!(version(&open()).unwrap(), 2);
        fihirana_contract::shelf(|| SqliteShelf { db: open() });
        fihirana_contract::plan(|| SqlitePlans { db: open() });
        fihirana_contract::annotations(|| SqliteAnnotations { db: open() });
        let updates = SqliteUpdates { db: open() };
        let update = Update {
            json: "[]".into(),
            checked: Date::new(2027, 1, 1),
        };
        updates.save_update("a", &update).unwrap();
        assert_eq!(updates.update("a").unwrap(), Some(update));
    }

    #[test]
    fn a_broken_migration_leaves_the_base_as_it_was() {
        let mut db = prepared(memory()).unwrap();
        let broken = [MIGRATIONS[0], ADDITION, "ALTER TABLE absent ADD COLUMN x"];
        assert!(migrate(&mut db, &broken).is_err());
        assert_eq!(version(&db).unwrap(), 1);
        assert!(db.prepare("SELECT color FROM collections").is_err());
    }

    #[test]
    fn every_migration_only_adds() {
        for sql in MIGRATIONS {
            let sql = sql.to_uppercase();
            assert!(!sql.contains("DROP ") && !sql.contains("RENAME "), "{sql}");
        }
    }
}
