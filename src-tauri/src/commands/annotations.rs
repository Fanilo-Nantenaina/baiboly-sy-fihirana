use super::{CommandResult, with};
use fihirana_core::annotations::{AnnotatedVerse, AnnotationRepository, MarkColor};
use fihirana_core::quote::VerseId;
use fihirana_library::Library;
use fihirana_store::SqliteAnnotations;
use std::sync::Mutex;
use tauri::State;

type Shared<'a> = State<'a, Mutex<SqliteAnnotations>>;

#[tauri::command(async)]
pub fn annotations(
    state: Shared<'_>,
    library: State<'_, Mutex<Library>>,
) -> CommandResult<Vec<AnnotatedVerse>> {
    let annotations = with(&state, |s| s.annotations())?;
    with(&library, |l| l.annotated(annotations))
}

#[tauri::command]
pub fn set_color(
    state: Shared<'_>,
    selection: Vec<VerseId>,
    color: Option<MarkColor>,
) -> CommandResult<()> {
    with(&state, |s| s.set_color(&selection, color))
}

#[tauri::command]
pub fn set_note(state: Shared<'_>, verse: VerseId, note: String) -> CommandResult<()> {
    with(&state, |s| s.set_note(&verse, &note))
}
