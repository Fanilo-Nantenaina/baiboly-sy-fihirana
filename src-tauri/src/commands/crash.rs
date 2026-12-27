use crate::crash::Crash;
use tauri::State;

#[tauri::command]
pub fn last_crash(crash: State<'_, Crash>) -> Option<String> {
    crash.take()
}
