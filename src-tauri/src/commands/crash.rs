use crate::crash::{Crash, Loss};
use tauri::State;

#[tauri::command]
pub fn last_crash(crash: State<'_, Crash>) -> Option<String> {
    crash.take()
}

#[tauri::command]
pub fn belongings_lost(loss: State<'_, Loss>) -> bool {
    loss.take()
}
