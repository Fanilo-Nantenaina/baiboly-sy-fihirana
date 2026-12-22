use crate::Device;
use crate::models::{SharedText, SystemBars};
use tauri::{AppHandle, Manager, Runtime, command};

#[command]
pub async fn share<R: Runtime>(
    app: AppHandle<R>,
    text: String,
    title: Option<String>,
) -> Result<bool, String> {
    app.state::<Device<R>>().share(SharedText { text, title })
}

#[command]
pub async fn keep_awake<R: Runtime>(app: AppHandle<R>, enabled: bool) -> Result<(), String> {
    app.state::<Device<R>>().keep_awake(enabled)
}

#[command]
pub async fn safe_area<R: Runtime>(app: AppHandle<R>) -> Result<(), String> {
    app.state::<Device<R>>().safe_area()
}

#[command]
pub async fn system_bars<R: Runtime>(
    app: AppHandle<R>,
    dark: bool,
    follow_system: bool,
    background: String,
) -> Result<(), String> {
    app.state::<Device<R>>().system_bars(SystemBars {
        dark,
        follow_system,
        background,
    })
}
