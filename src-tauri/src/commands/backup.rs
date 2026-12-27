use super::{CommandResult, with};
use fihirana_core::backup::{BackupInfo, BackupRepository};
use fihirana_core::failure::Failure;
use fihirana_store::SqliteShelf;
use std::fs;
use std::path::PathBuf;
use std::sync::Mutex;
use tauri::{AppHandle, Manager, State};
use tauri_plugin_device::{DeviceExt, Document};

type Shared<'a> = State<'a, Mutex<SqliteShelf>>;

const OUTGOING: &str = "tahiry-mivoaka";
const INCOMING: &str = "tahiry-miditra";

fn exchange_file(app: &AppHandle, name: &str) -> CommandResult<PathBuf> {
    let folder = app.path().app_cache_dir().map_err(Failure::device)?;
    fs::create_dir_all(&folder).map_err(Failure::device)?;
    Ok(folder.join(name))
}

/// `false` si l’utilisateur renonce à choisir un emplacement.
#[tauri::command(async)]
pub fn save_backup(app: AppHandle, state: Shared<'_>, info: BackupInfo) -> CommandResult<bool> {
    let path = exchange_file(&app, OUTGOING)?;
    let name = format!("Baiboly-tahiry-{}.baiboly", info.created);
    let saved = with(&state, |s| s.export(&path, &info)).and_then(|()| {
        let document = Document {
            path: path.clone(),
            name,
        };
        app.device()
            .save_document(document)
            .map_err(Failure::device)
    });
    let _ = fs::remove_file(path);
    saved
}

/// La sauvegarde choisie, vérifiée mais pas encore restaurée ; rien si l’utilisateur annule.
#[tauri::command(async)]
pub fn choose_backup(app: AppHandle, state: Shared<'_>) -> CommandResult<Option<BackupInfo>> {
    let path = exchange_file(&app, INCOMING)?;
    let chosen = app.device().open_document(&path);
    if !chosen.map_err(Failure::device)? {
        return Ok(None);
    }
    let info = with(&state, |s| s.inspect(&path));
    if info.is_err() {
        let _ = fs::remove_file(path);
    }
    info.map(Some)
}

#[tauri::command(async)]
pub fn restore_backup(app: AppHandle, state: Shared<'_>) -> CommandResult<BackupInfo> {
    let path = exchange_file(&app, INCOMING)?;
    let restored = with(&state, |s| s.restore(&path));
    let _ = fs::remove_file(path);
    restored
}
