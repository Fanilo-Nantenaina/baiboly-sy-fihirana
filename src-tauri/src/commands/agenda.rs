use super::{CommandResult, with};
use fihirana_core::calendar::Date;
use fihirana_core::lectionary::SeriesSetting;
use fihirana_library::Library;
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
    let agenda = with(&state, |l| l.agenda(from, setting))?;
    let days = serde_json::to_string(&agenda.days).map_err(|e| e.to_string())?;
    let verses = serde_json::to_string(&agenda.verses).map_err(|e| e.to_string())?;
    app.device().publish_agenda(days, verses)
}
