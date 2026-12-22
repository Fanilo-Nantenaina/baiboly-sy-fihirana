use super::{CommandResult, with};
use crate::library::Library;
use fihirana_core::calendar::{Celebration, Date};
use fihirana_core::lectionary::{Direction, SeriesSetting, SundayReadings};
use fihirana_core::liturgy::Service;
use fihirana_core::model::{Book, HymnSummary, Hymnal};
use fihirana_core::moments::Suggestion;
use fihirana_core::profile::Profile;
use fihirana_core::query::{Reply, Scope};
use fihirana_core::quote::{Quote, VerseId};
use fihirana_core::related::Related;
use std::sync::Mutex;
use tauri::State;

type Shared<'a> = State<'a, Mutex<Library>>;

#[tauri::command]
pub fn profile(state: Shared<'_>) -> CommandResult<Profile> {
    with(&state, |l| Ok(l.profile().clone()))
}

#[tauri::command]
pub fn ask(state: Shared<'_>, input: String, scope: Option<Scope>) -> CommandResult<Reply> {
    with(&state, |l| l.ask(&input, scope.unwrap_or_default()))
}

#[tauri::command]
pub fn related(state: Shared<'_>, input: String) -> CommandResult<Vec<Related>> {
    with(&state, |l| l.related(&input))
}

#[tauri::command]
pub fn celebrations(
    state: Shared<'_>,
    input: String,
    from: Date,
    setting: SeriesSetting,
) -> CommandResult<Vec<Celebration>> {
    with(&state, |l| Ok(l.celebrations(&input, from, setting)))
}

#[tauri::command]
pub fn suggestions(state: Shared<'_>, date: Date, hour: u32) -> CommandResult<Vec<Suggestion>> {
    with(&state, |l| l.suggestions(date, hour))
}

#[tauri::command]
pub fn quote_verses(state: Shared<'_>, selection: Vec<VerseId>) -> CommandResult<Quote> {
    with(&state, |l| l.quote_verses(&selection))
}

#[tauri::command]
pub fn quote_hymn(state: Shared<'_>, hymnal: String, number: u32) -> CommandResult<String> {
    with(&state, |l| l.quote_hymn(&hymnal, number))
}

#[tauri::command]
pub fn books(state: Shared<'_>) -> CommandResult<Vec<Book>> {
    with(&state, |l| Ok(l.books()))
}

#[tauri::command]
pub fn hymnals(state: Shared<'_>) -> CommandResult<Vec<Hymnal>> {
    with(&state, |l| l.hymnals())
}

#[tauri::command]
pub fn hymn_index(state: Shared<'_>, hymnal: String) -> CommandResult<Vec<HymnSummary>> {
    with(&state, |l| l.hymn_index(&hymnal))
}

#[tauri::command]
pub fn sunday(
    state: Shared<'_>,
    from: Date,
    direction: Direction,
    setting: SeriesSetting,
) -> CommandResult<SundayReadings> {
    with(&state, |l| Ok(l.sunday(from, direction, setting)))
}

#[tauri::command]
pub fn liturgy(state: Shared<'_>) -> CommandResult<Vec<Service>> {
    with(&state, |l| Ok(l.liturgy().to_vec()))
}
