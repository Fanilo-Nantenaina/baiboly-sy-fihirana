use crate::shelf::SqliteShelf;
use crate::user::failure;
use crate::{annotations, plan};
use fihirana_core::backup::{BackupInfo, BackupRepository};
use fihirana_core::failure::Failure;
use fihirana_core::repository::RepositoryResult;
use fihirana_core::shelf::ShelfRepository;
use rusqlite::types::Value;
use rusqlite::{Connection, OpenFlags, params_from_iter};
use std::fs;
use std::path::Path;

const APPLICATION: &str = "baiboly-sy-fihirana";
const FORMAT: u32 = 1;
const META: &str = "backup_meta";

type Check = fn(&Connection) -> RepositoryResult<()>;

/// Relectures qui refusent une sauvegarde que l’application ne saurait plus ouvrir.
const CHECKS: [(&str, Check); 2] = [
    ("plans", |db| plan::load(db).map(drop)),
    ("annotations", |db| {
        annotations::load(db).map(drop).map_err(failure)
    }),
];

fn quoted(name: &str) -> String {
    format!("\"{}\"", name.replace('"', "\"\""))
}

fn tables(db: &Connection) -> rusqlite::Result<Vec<String>> {
    db.prepare(
        "SELECT name FROM sqlite_master WHERE type = 'table'
         AND name NOT LIKE 'sqlite\\_%' ESCAPE '\\' AND sql NOT LIKE 'CREATE VIRTUAL%'",
    )?
    .query_map([], |r| r.get(0))?
    .collect()
}

fn columns(db: &Connection, table: &str) -> rusqlite::Result<Vec<String>> {
    db.prepare("SELECT name FROM pragma_table_info(?1)")?
        .query_map([table], |r| r.get(0))?
        .collect()
}

fn stamp(copy: &Connection, info: &BackupInfo) -> rusqlite::Result<()> {
    copy.execute_batch(&format!(
        "DROP TABLE IF EXISTS {META};
         CREATE TABLE {META} (application TEXT, format INTEGER, created TEXT, settings TEXT);"
    ))?;
    copy.execute(
        &format!("INSERT INTO {META} VALUES (?1, ?2, ?3, ?4)"),
        (APPLICATION, FORMAT, &info.created, &info.settings),
    )?;
    Ok(())
}

fn open(path: &Path) -> RepositoryResult<(Connection, BackupInfo)> {
    let copy = Connection::open_with_flags(path, OpenFlags::SQLITE_OPEN_READ_ONLY)
        .map_err(Failure::backup)?;
    let (application, format, info): (String, u32, BackupInfo) = copy
        .query_row(
            &format!("SELECT application, format, created, settings FROM {META}"),
            [],
            |r| {
                let info = BackupInfo {
                    created: r.get(2)?,
                    settings: r.get(3)?,
                };
                Ok((r.get(0)?, r.get(1)?, info))
            },
        )
        .map_err(Failure::backup)?;
    if application != APPLICATION || format > FORMAT {
        return Err(Failure::backup("sauvegarde d’un autre format"));
    }
    let health: String = copy
        .query_row("PRAGMA integrity_check(1)", [], |r| r.get(0))
        .map_err(Failure::backup)?;
    if health != "ok" {
        return Err(Failure::backup(health));
    }
    Ok((copy, info))
}

fn copy_rows(from: &Connection, to: &Connection, table: &str) -> rusqlite::Result<()> {
    let known = columns(from, table)?;
    let shared: Vec<String> = columns(to, table)?
        .into_iter()
        .filter(|column| known.contains(column))
        .map(|column| quoted(&column))
        .collect();
    if shared.is_empty() {
        return Ok(());
    }
    let (table, list) = (quoted(table), shared.join(", "));
    let marks = vec!["?"; shared.len()].join(", ");
    let mut insert = to.prepare(&format!("INSERT INTO {table} ({list}) VALUES ({marks})"))?;
    let mut select = from.prepare(&format!("SELECT {list} FROM {table}"))?;
    let mut rows = select.query([])?;
    while let Some(row) = rows.next()? {
        let values = (0..shared.len())
            .map(|i| row.get::<_, Value>(i))
            .collect::<rusqlite::Result<Vec<_>>>()?;
        insert.execute(params_from_iter(values))?;
    }
    Ok(())
}

/// Une table que la sauvegarde ne connaît pas garde ses données actuelles.
fn replace(from: &Connection, to: &Connection) -> rusqlite::Result<Vec<String>> {
    to.pragma_update(None, "defer_foreign_keys", true)?;
    let saved = tables(from)?;
    let shared: Vec<String> = tables(to)?
        .into_iter()
        .filter(|table| table != META && saved.contains(table))
        .collect();
    for table in &shared {
        to.execute(&format!("DELETE FROM {}", quoted(table)), [])?;
    }
    shared
        .iter()
        .try_for_each(|table| copy_rows(from, to, table))?;
    Ok(shared)
}

impl BackupRepository for SqliteShelf {
    fn export(&self, to: &Path, info: &BackupInfo) -> RepositoryResult<()> {
        if to.exists() {
            fs::remove_file(to).map_err(failure)?;
        }
        let target = to.to_str().ok_or_else(|| failure("chemin illisible"))?;
        self.db
            .execute("VACUUM INTO ?1", [target])
            .map_err(failure)?;
        stamp(&Connection::open(to).map_err(failure)?, info).map_err(failure)
    }

    fn inspect(&self, from: &Path) -> RepositoryResult<BackupInfo> {
        open(from).map(|(_, info)| info)
    }

    fn restore(&self, from: &Path) -> RepositoryResult<BackupInfo> {
        let (copy, info) = open(from)?;
        let transaction = self.db.unchecked_transaction().map_err(failure)?;
        let replaced = replace(&copy, &transaction).map_err(Failure::backup)?;
        self.shelf()?;
        for (table, check) in CHECKS {
            if replaced.iter().any(|name| name == table) {
                check(&transaction)?;
            }
        }
        transaction.commit().map_err(failure)?;
        Ok(info)
    }
}
