pub mod agenda;
pub mod annotations;
pub mod backup;
pub mod church;
pub mod content;
pub mod plan;
pub mod shelf;
pub mod updates;

use fihirana_core::repository::RepositoryResult;
use std::sync::Mutex;
use tauri::State;

type CommandResult<T> = Result<T, String>;

fn with<S: Send + 'static, T>(
    state: &State<'_, Mutex<S>>,
    action: impl FnOnce(&mut S) -> RepositoryResult<T>,
) -> CommandResult<T> {
    let mut service = state.lock().map_err(|e| e.to_string())?;
    action(&mut service).map_err(|e| e.to_string())
}
