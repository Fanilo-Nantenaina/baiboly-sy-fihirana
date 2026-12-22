use super::{CommandResult, with};
use crate::library::Library;
use fihirana_core::calendar::Date;
use fihirana_core::lectionary::SeriesSetting;
use std::sync::Mutex;
use tauri::{AppHandle, State};
use tauri_plugin_device::DeviceExt;

#[tauri::command(async)]
pub fn publish_agenda(
    app: AppHandle,
    state: State<'_, Mutex<Library>>,
    from: Date,
    setting: Option<SeriesSetting>,
) -> CommandResult<()> {
    let days = with(&state, |l| Ok(l.agenda(from, setting)))?;
    let json = serde_json::to_string(&days).map_err(|e| e.to_string())?;
    app.device().publish_agenda(json)
}
