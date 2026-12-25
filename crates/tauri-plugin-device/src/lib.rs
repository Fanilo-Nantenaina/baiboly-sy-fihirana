mod commands;
#[cfg(desktop)]
mod desktop;
#[cfg(mobile)]
mod mobile;
mod models;

#[cfg(desktop)]
pub use desktop::Device;
#[cfg(mobile)]
pub use mobile::Device;
pub use models::{Document, Reminders, SharedText, SystemBars};
use tauri::plugin::{Builder, TauriPlugin};
use tauri::{Manager, Runtime, State};

const SAFE_AREA_REQUEST: &str = "window.__TAURI_INTERNALS__.invoke('plugin:device|safe_area')";

pub trait DeviceExt<R: Runtime> {
    fn device(&self) -> State<'_, Device<R>>;
}

impl<R: Runtime, T: Manager<R>> DeviceExt<R> for T {
    fn device(&self) -> State<'_, Device<R>> {
        self.state()
    }
}

pub fn init<R: Runtime>() -> TauriPlugin<R> {
    Builder::new("device")
        .js_init_script(SAFE_AREA_REQUEST.to_owned())
        .invoke_handler(tauri::generate_handler![
            commands::share,
            commands::share_image,
            commands::set_reminders,
            commands::allow_notifications,
            commands::keep_awake,
            commands::system_bars,
            commands::safe_area,
            commands::take_destination,
        ])
        .setup(|app, api| {
            app.manage(Device::new(app, api)?);
            Ok(())
        })
        .build()
}
