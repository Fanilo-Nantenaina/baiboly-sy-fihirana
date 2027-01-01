use super::{CommandResult, with};
use crate::published;
use fihirana_core::calendar::Date;
use fihirana_core::devotion::Devotion;
use fihirana_core::profile::Profile;
use fihirana_library::{Freshness, Library};
use std::sync::Mutex;
use tauri::State;

type Shared<'a> = State<'a, Mutex<Library>>;

#[tauri::command(async)]
pub fn profiles(state: Shared<'_>) -> CommandResult<Vec<Profile>> {
    with(&state, |l| Ok(l.profiles().to_vec()))
}

#[tauri::command(async)]
pub fn choose_profile(state: Shared<'_>, id: String) -> CommandResult<Profile> {
    with(&state, |l| l.choose(&id).cloned())
}

#[tauri::command(async)]
pub fn readings_freshness(state: Shared<'_>, today: Date) -> CommandResult<Option<Freshness>> {
    with(&state, |l| l.freshness(today))
}

/// Le téléchargement se fait sans retenir la bibliothèque : l’app reste utilisable.
#[tauri::command(async)]
pub fn update_readings(state: Shared<'_>, today: Date) -> CommandResult<Option<Freshness>> {
    let books = with(&state, |l| Ok(l.freshness(today)?.map(|_| l.books())))?;
    let Some(books) = books else {
        return Ok(None);
    };
    let days = published::download(&books, today)?;
    with(&state, |l| {
        l.keep_published(days, today)?;
        l.freshness(today)
    })
}

/// La méditation la plus récente, demandée à son site.
#[tauri::command(async)]
pub fn latest_devotion(state: Shared<'_>, today: Date) -> CommandResult<Devotion> {
    let books = with(&state, |l| Ok(l.books()))?;
    let devotion = published::latest_devotion(&books, today)?;
    with(&state, |l| l.openable(devotion))
}
