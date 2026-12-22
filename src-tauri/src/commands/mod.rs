pub mod agenda;
pub mod annotations;
pub mod backup;
pub mod content;
pub mod plan;
pub mod shelf;

use fihirana_core::repository::RepositoryResult;
use std::sync::Mutex;
use tauri::State;

type CommandResult<T> = Result<T, String>;

fn with<S: Send + 'static, T>(
    state: &State<'_, Mutex<S>>,
    action: impl FnOnce(&S) -> RepositoryResult<T>,
) -> CommandResult<T> {
    let service = state.lock().map_err(|e| e.to_string())?;
    action(&service).map_err(|e| e.to_string())
}
