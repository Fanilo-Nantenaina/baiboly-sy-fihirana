use super::CommandResult;
use crate::updates::{Offer, Updates};
use fihirana_core::failure::Failure;
use tauri::ipc::Channel;
use tauri::{AppHandle, State};
use tauri_plugin_device::DeviceExt;

#[tauri::command(async)]
pub fn check_update(updates: State<'_, Updates>) -> CommandResult<Option<Offer>> {
    updates.check().map_err(Failure::network)
}

/// `false` si l’on a renoncé en route ; `progress` reçoit le nombre d’octets déjà là.
#[tauri::command(async)]
pub fn download_update(updates: State<'_, Updates>, progress: Channel<u64>) -> CommandResult<bool> {
    let report = |received| {
        let _ = progress.send(received);
    };
    updates.download(&report).map_err(Failure::network)
}

#[tauri::command]
pub fn stop_update(updates: State<'_, Updates>) {
    updates.stop();
}

/// `true` si la version est posée et n’attend qu’un redémarrage ; sinon, le système demande l’accord.
#[tauri::command(async)]
pub fn install_update(app: AppHandle, updates: State<'_, Updates>) -> CommandResult<bool> {
    let path = updates.package().map_err(Failure::device)?;
    app.device().install(&path).map_err(Failure::device)
}

#[tauri::command(async)]
pub fn confirm_update(app: AppHandle) -> CommandResult<()> {
    app.device().confirm_engine().map_err(Failure::device)
}

#[tauri::command(async)]
pub fn restart_updated(app: AppHandle) -> CommandResult<()> {
    app.device().restart().map_err(Failure::device)
}
