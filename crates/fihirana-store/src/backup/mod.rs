mod legacy;

use crate::shelf::SqliteShelf;
use crate::user::failure;
use crate::{annotations, plan};
use fihirana_core::backup::{Backup, BackupInfo, Belongings, FORMAT, VERSION};
use fihirana_core::failure::Failure;
use fihirana_core::repository::RepositoryResult;
use fihirana_core::shelf::{Shelf, ShelfRepository};
use rusqlite::Connection;
use std::fs;
use std::io::Read;
use std::path::Path;

const SQLITE: &[u8] = b"SQLite format 3\0";

fn is_legacy(path: &Path) -> RepositoryResult<bool> {
    let mut head = Vec::new();
    let file = fs::File::open(path).map_err(Failure::backup)?;
    file.take(SQLITE.len() as u64)
        .read_to_end(&mut head)
        .map_err(Failure::backup)?;
    Ok(head == SQLITE)
}

fn read(path: &Path) -> RepositoryResult<(BackupInfo, Belongings)> {
    let text = fs::read_to_string(path).map_err(Failure::backup)?;
    let backup: Backup = serde_json::from_str(&text).map_err(Failure::backup)?;
    let belongings: Belongings = serde_json::from_str(&backup.kept).map_err(Failure::backup)?;
    if backup.format != FORMAT || belongings.version > VERSION {
        return Err(Failure::backup("sauvegarde d’un autre format"));
    }
    Ok((backup.info, belongings))
}

fn replace(db: &Connection, belongings: &Belongings) -> RepositoryResult<()> {
    let shelf = Shelf {
        favorites: belongings.favorites.clone(),
        history: belongings.history.clone(),
        collections: belongings.collections.clone(),
    };
    crate::shelf::replace(db, &shelf)?;
    annotations::replace(db, &belongings.annotations)?;
    plan::replace(db, belongings.plan.as_ref())
}

impl SqliteShelf {
    pub fn export(&self, to: &Path, info: &BackupInfo) -> RepositoryResult<()> {
        let Shelf {
            favorites,
            history,
            collections,
        } = self.shelf()?;
        let belongings = Belongings {
            version: VERSION,
            favorites,
            history,
            collections,
            annotations: annotations::load(&self.db).map_err(failure)?,
            plan: plan::load(&self.db)?,
        };
        let backup = Backup {
            format: FORMAT.into(),
            info: info.clone(),
            kept: serde_json::to_string(&belongings).map_err(failure)?,
        };
        let text = serde_json::to_string(&backup).map_err(failure)?;
        fs::write(to, text).map_err(failure)
    }

    pub fn inspect(&self, from: &Path) -> RepositoryResult<BackupInfo> {
        if is_legacy(from)? {
            return legacy::open(from).map(|(_, info)| info);
        }
        read(from).map(|(info, _)| info)
    }

    /// Remplace les données par celles de la sauvegarde, ou les laisse intactes en cas d’échec.
    pub fn restore(&self, from: &Path) -> RepositoryResult<BackupInfo> {
        let transaction = self.db.unchecked_transaction().map_err(failure)?;
        let info = if is_legacy(from)? {
            let (copy, info) = legacy::open(from)?;
            legacy::restore(&copy, &transaction)?;
            info
        } else {
            let (info, belongings) = read(from)?;
            replace(&transaction, &belongings)?;
            info
        };
        self.shelf()?;
        transaction.commit().map_err(failure)?;
        Ok(info)
    }
}
