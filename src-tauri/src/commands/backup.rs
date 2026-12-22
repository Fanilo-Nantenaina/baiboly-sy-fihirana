use super::{CommandResult, with};
use fihirana_core::backup::{BackupInfo, BackupRepository};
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
    let folder = app.path().app_cache_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
    Ok(folder.join(name))
}

/// `false` si l’utilisateur renonce à choisir un emplacement.
#[tauri::command(async)]
pub fn save_backup(app: AppHandle, state: Shared<'_>, info: BackupInfo) -> CommandResult<bool> {
    let path = exchange_file(&app, OUTGOING)?;
    let name = format!("Baiboly-tahiry-{}.baiboly", info.created);
    let saved = with(&state, |s| s.export(&path, &info)).and_then(|()| {
        app.device().save_document(Document {
            path: path.clone(),
            name,
        })
    });
    let _ = fs::remove_file(path);
    saved
}

/// La sauvegarde choisie, vérifiée mais pas encore restaurée ; rien si l’utilisateur annule.
#[tauri::command(async)]
pub fn choose_backup(app: AppHandle, state: Shared<'_>) -> CommandResult<Option<BackupInfo>> {
    let path = exchange_file(&app, INCOMING)?;
    if !app.device().open_document(&path)? {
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
