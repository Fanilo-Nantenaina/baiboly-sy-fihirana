mod commands;
#[cfg(desktop)]
mod desktop;
#[cfg(mobile)]
mod mobile;
mod models;

#[cfg(desktop)]
use desktop::Device;
#[cfg(mobile)]
use mobile::Device;
pub use models::{SharedText, SystemBars};
use tauri::plugin::{Builder, TauriPlugin};
use tauri::{Manager, Runtime};

const SAFE_AREA_REQUEST: &str = "window.__TAURI_INTERNALS__.invoke('plugin:device|safe_area')";

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("device")
        .js_init_script(SAFE_AREA_REQUEST.to_owned())
        .invoke_handler(tauri::generate_handler![
            commands::share,
            commands::keep_awake,
            commands::system_bars,
            commands::safe_area,
        ])
        .setup(|app, api| {
            app.manage(Device::new(app, api)?);
            Ok(())
        })
        .build()
}
