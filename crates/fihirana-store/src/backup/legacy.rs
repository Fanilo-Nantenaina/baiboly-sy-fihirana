//! Sauvegardes d’avant la 0.11.0 : la base SQLite elle-même, que l’on sait encore relire.

use crate::user::failure;
use crate::{annotations, plan};
use fihirana_core::backup::BackupInfo;
use fihirana_core::failure::Failure;
use fihirana_core::repository::RepositoryResult;
use rusqlite::types::Value;
use rusqlite::{Connection, OpenFlags, params_from_iter};
use std::path::Path;

const APPLICATION: &str = "baiboly-sy-fihirana";
const FORMAT: u32 = 1;
const META: &str = "backup_meta";
/// Lectures reçues en ligne : elles appartiennent au téléphone, pas au lecteur.
const RECEIVED: &str = "updates";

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

pub fn open(path: &Path) -> RepositoryResult<(Connection, BackupInfo)> {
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
                    choices: None,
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
        .filter(|table| ![META, RECEIVED].contains(&table.as_str()) && saved.contains(table))
        .collect();
    for table in &shared {
        to.execute(&format!("DELETE FROM {}", quoted(table)), [])?;
    }
    shared
        .iter()
        .try_for_each(|table| copy_rows(from, to, table))?;
    Ok(shared)
}

pub fn restore(from: &Connection, to: &Connection) -> RepositoryResult<()> {
    let replaced = replace(from, to).map_err(Failure::backup)?;
    let mut checks = CHECKS.into_iter();
    checks
        .try_for_each(
            |(table, check)| match replaced.iter().any(|name| name == table) {
                true => check(to),
                false => Ok(()),
            },
        )
        .map_err(Failure::backup)
}
