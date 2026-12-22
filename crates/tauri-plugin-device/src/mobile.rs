use crate::models::{SharedText, SystemBars};
use serde::Serialize;
use serde::de::DeserializeOwned;
use tauri::plugin::{PluginApi, PluginHandle};
use tauri::{AppHandle, Runtime};

#[cfg(target_os = "android")]
const PLUGIN_IDENTIFIER: &str = "mg.fihirana.device";

#[derive(Serialize)]
struct KeepAwake {
    enabled: bool,
}

pub struct Device<R: Runtime>(PluginHandle<R>);

impl<R: Runtime> Device<R> {
    pub fn new<C: DeserializeOwned>(
        _: &AppHandle<R>,
        api: PluginApi<R, C>,
    ) -> Result<Self, Box<dyn std::error::Error>> {
        Ok(Self(api.register_android_plugin(
            PLUGIN_IDENTIFIER,
            "DevicePlugin",
        )?))
    }

    pub fn share(&self, shared: SharedText) -> Result<bool, String> {
        self.run("share", shared).map(|()| true)
    }

    pub fn keep_awake(&self, enabled: bool) -> Result<(), String> {
        self.run("keepAwake", KeepAwake { enabled })
    }

    pub fn safe_area(&self) -> Result<(), String> {
        self.run("safeArea", ())
    }

    pub fn system_bars(&self, bars: SystemBars) -> Result<(), String> {
        self.run("systemBars", bars)
    }

    fn run(&self, command: &str, payload: impl Serialize) -> Result<(), String> {
        self.0
            .run_mobile_plugin::<()>(command, payload)
            .map_err(|e| e.to_string())
    }
}
