use super::{CommandResult, with};
use fihirana_core::calendar::{Celebration, Date};
use fihirana_core::lectionary::{DayReadings, Direction, LectionaryYear, SeriesSetting};
use fihirana_core::liturgy::Service;
use fihirana_core::model::{Book, HymnSummary, Hymnal};
use fihirana_core::moments::Suggestion;
use fihirana_core::month::DayOutline;
use fihirana_core::prayers::PrayerGroup;
use fihirana_core::query::{Reply, Scope};
use fihirana_core::quote::{Quote, VerseId};
use fihirana_core::related::Related;
use fihirana_core::themes::ThemeEntries;
use fihirana_library::{Library, Sunday};
use std::sync::Mutex;
use tauri::State;

type Shared<'a> = State<'a, Mutex<Library>>;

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
    setting: Option<SeriesSetting>,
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
pub fn prayers(state: Shared<'_>, church: String) -> CommandResult<Vec<PrayerGroup>> {
    with(&state, |l| l.prayers(&church))
}

#[tauri::command]
pub fn quote_prayer(state: Shared<'_>, church: String, id: String) -> CommandResult<String> {
    with(&state, |l| l.quote_prayer(&church, &id))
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
) -> CommandResult<Sunday> {
    with(&state, |l| l.sunday(from, direction, setting))
}

#[tauri::command]
pub fn hymn_themes(
    state: Shared<'_>,
    from: Date,
    setting: Option<SeriesSetting>,
) -> CommandResult<Vec<ThemeEntries>> {
    with(&state, |l| l.themes(from, setting))
}

#[tauri::command]
pub fn lectionary_years(
    state: Shared<'_>,
    today: Date,
    setting: Option<SeriesSetting>,
) -> CommandResult<Vec<LectionaryYear>> {
    with(&state, |l| Ok(l.lectionary_years(today, setting)))
}

#[tauri::command]
pub fn lectionary_year(
    state: Shared<'_>,
    year: i32,
    setting: Option<SeriesSetting>,
) -> CommandResult<Vec<DayReadings>> {
    with(&state, |l| Ok(l.lectionary_year(year, setting)))
}

#[tauri::command]
pub fn month(
    state: Shared<'_>,
    year: i32,
    month: u32,
    setting: Option<SeriesSetting>,
) -> CommandResult<Vec<DayOutline>> {
    with(&state, |l| Ok(l.month(year, month, setting)))
}

#[tauri::command]
pub fn daily_verse(state: Shared<'_>, date: Date) -> CommandResult<Option<Quote>> {
    with(&state, |l| l.daily_verse(date))
}

#[tauri::command]
pub fn liturgy(state: Shared<'_>) -> CommandResult<Vec<Service>> {
    with(&state, |l| Ok(l.liturgy().to_vec()))
}

#[tauri::command]
pub fn rite(state: Shared<'_>, id: String) -> CommandResult<Vec<Service>> {
    with(&state, |l| l.rite(&id))
}
