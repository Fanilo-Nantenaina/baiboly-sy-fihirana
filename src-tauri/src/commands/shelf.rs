use super::{CommandResult, with};
use fihirana_core::shelf::{Collection, Entry, Shelf, ShelfRepository};
use fihirana_library::Library;
use fihirana_store::SqliteShelf;
use std::sync::Mutex;
use tauri::State;

type Shared<'a> = State<'a, Mutex<SqliteShelf>>;

#[tauri::command(async)]
pub fn shelf(state: Shared<'_>, library: State<'_, Mutex<Library>>) -> CommandResult<Shelf> {
    let shelf = with(&state, |s| s.shelf())?;
    with(&library, |l| l.renewed(shelf))
}

#[tauri::command]
pub fn set_favorite(state: Shared<'_>, entry: Entry, favorite: bool) -> CommandResult<()> {
    with(&state, |s| s.set_favorite(&entry, favorite))
}

#[tauri::command]
pub fn record(state: Shared<'_>, entry: Entry) -> CommandResult<()> {
    with(&state, |s| s.record(&entry))
}

#[tauri::command]
pub fn clear_history(state: Shared<'_>) -> CommandResult<()> {
    with(&state, |s| s.clear_history())
}

#[tauri::command]
pub fn create_collection(
    state: Shared<'_>,
    name: String,
    entries: Vec<Entry>,
) -> CommandResult<i64> {
    with(&state, |s| s.create_collection(&name, &entries))
}

#[tauri::command]
pub fn save_collection(state: Shared<'_>, collection: Collection) -> CommandResult<()> {
    with(&state, |s| s.save_collection(&collection))
}

#[tauri::command]
pub fn delete_collection(state: Shared<'_>, id: i64) -> CommandResult<()> {
    with(&state, |s| s.delete_collection(id))
}
