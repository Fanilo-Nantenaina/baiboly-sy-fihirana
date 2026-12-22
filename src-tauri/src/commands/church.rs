use super::{CommandResult, with};
use crate::library::Library;
use crate::published::{self, Freshness};
use fihirana_core::calendar::Date;
use fihirana_core::profile::Profile;
use std::sync::Mutex;
use tauri::State;

type Shared<'a> = State<'a, Mutex<Library>>;

#[tauri::command]
pub fn profiles(state: Shared<'_>) -> CommandResult<Vec<Profile>> {
    with(&state, |l| Ok(l.profiles().to_vec()))
}

#[tauri::command(async)]
pub fn choose_profile(state: Shared<'_>, id: String) -> CommandResult<Profile> {
    with(&state, |l| l.choose(&id).cloned())
}

#[tauri::command]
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
    let days = published::download(&books, today).map_err(|e| e.to_string())?;
    with(&state, |l| {
        l.keep_published(days, today)?;
        l.freshness(today)
    })
}
