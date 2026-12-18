use crate::library::Library;
use fihirana_core::calendar::Date;
use fihirana_core::lectionary::{SeriesSetting, SundayReadings};
use fihirana_core::liturgy::Service;
use fihirana_core::model::{Answer, Book, Hymn, HymnSummary, Passage};
use fihirana_core::repository::RepositoryError;
use std::sync::Mutex;
use tauri::State;

pub type Shared = Mutex<Library>;
type CommandResult<T> = Result<T, String>;

fn with<T>(
    state: &State<'_, Shared>,
    action: impl FnOnce(&Library) -> Result<T, RepositoryError>,
) -> CommandResult<T> {
    let library = state.lock().map_err(|e| e.to_string())?;
    action(&library).map_err(|e| e.to_string())
}

#[tauri::command]
pub fn ask(state: State<'_, Shared>, input: String) -> CommandResult<Answer> {
    with(&state, |l| l.ask(&input))
}

#[tauri::command]
pub fn books(state: State<'_, Shared>) -> CommandResult<Vec<Book>> {
    with(&state, |l| Ok(l.books()))
}

#[tauri::command]
pub fn chapter(state: State<'_, Shared>, book: String, chapter: u32) -> CommandResult<Option<Passage>> {
    with(&state, |l| l.chapter(&book, chapter))
}

#[tauri::command]
pub fn hymnals(state: State<'_, Shared>) -> CommandResult<Vec<(String, String)>> {
    with(&state, |l| l.hymnals())
}

#[tauri::command]
pub fn hymn_index(state: State<'_, Shared>, hymnal: String) -> CommandResult<Vec<HymnSummary>> {
    with(&state, |l| l.hymn_index(&hymnal))
}

#[tauri::command]
pub fn hymn(state: State<'_, Shared>, hymnal: String, number: u32) -> CommandResult<Option<Hymn>> {
    with(&state, |l| l.hymn(&hymnal, number))
}

#[tauri::command]
pub fn sunday(state: State<'_, Shared>, from: Date, setting: SeriesSetting) -> CommandResult<SundayReadings> {
    with(&state, |l| Ok(l.sunday(from, setting)))
}

#[tauri::command]
pub fn liturgy(state: State<'_, Shared>) -> CommandResult<Vec<Service>> {
    with(&state, |l| Ok(l.liturgy().to_vec()))
}
