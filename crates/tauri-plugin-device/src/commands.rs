use crate::DeviceExt;
use crate::models::{Document, Reminders, SharedText, SystemBars};
use base64::Engine;
use base64::prelude::BASE64_STANDARD;
use std::fs;
use tauri::{AppHandle, Manager, Runtime, command};

#[command]
pub async fn share<R: Runtime>(
    app: AppHandle<R>,
    text: String,
    title: Option<String>,
) -> Result<bool, String> {
    app.device().share(SharedText { text, title })
}

/// `image` : un PNG en base64, gardé dans le cache le temps de l’envoi.
#[command]
pub async fn share_image<R: Runtime>(
    app: AppHandle<R>,
    image: String,
    name: String,
) -> Result<bool, String> {
    let png = BASE64_STANDARD.decode(image).map_err(|e| e.to_string())?;
    let folder = app.path().app_cache_dir().map_err(|e| e.to_string())?;
    fs::create_dir_all(&folder).map_err(|e| e.to_string())?;
    let path = folder.join("andininy.png");
    fs::write(&path, png).map_err(|e| e.to_string())?;
    app.device().share_image(Document { path, name })
}

#[command]
pub async fn set_reminders<R: Runtime>(
    app: AppHandle<R>,
    eve: Option<u8>,
    verse: Option<u8>,
) -> Result<(), String> {
    app.device().set_reminders(Reminders { eve, verse })
}

#[command]
pub async fn allow_notifications<R: Runtime>(app: AppHandle<R>) -> Result<bool, String> {
    app.device().allow_notifications()
}

#[command]
pub async fn keep_awake<R: Runtime>(app: AppHandle<R>, enabled: bool) -> Result<(), String> {
    app.device().keep_awake(enabled)
}

#[command]
pub async fn safe_area<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    app.device().safe_area()
}

#[command]
pub async fn system_bars<R: Runtime>(
    app: AppHandle<R>,
    dark: bool,
    follow_system: bool,
    background: String,
) -> Result<(), String> {
    app.device().system_bars(SystemBars {
        dark,
        follow_system,
        background,
    })
}

#[command]
pub async fn take_destination<R: Runtime>(app: AppHandle<R>) -> Result<Option<String>, String> {
    app.device().take_destination()
}
