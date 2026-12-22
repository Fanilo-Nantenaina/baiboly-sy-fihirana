use crate::DeviceExt;
use crate::models::{SharedText, SystemBars};
use tauri::{AppHandle, Runtime, command};

#[command]
pub async fn share<R: Runtime>(
    app: AppHandle<R>,
    text: String,
    title: Option<String>,
) -> Result<bool, String> {
    app.device().share(SharedText { text, title })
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
