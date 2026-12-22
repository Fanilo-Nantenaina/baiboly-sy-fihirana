use crate::models::{SharedText, SystemBars};
use serde::de::DeserializeOwned;
use std::marker::PhantomData;
use tauri::plugin::PluginApi;
use tauri::{AppHandle, Runtime};

pub struct Device<R: Runtime>(PhantomData<fn() -> R>);

impl<R: Runtime> Device<R> {
    pub fn new<C: DeserializeOwned>(_: &AppHandle<R>, _: PluginApi<R, C>) -> tauri::Result<Self> {
        Ok(Self(PhantomData))
    }

    pub fn share(&self, _: SharedText) -> Result<bool, String> {
        Ok(false)
    }

    pub fn keep_awake(&self, _: bool) -> Result<(), String> {
        Ok(())
    }

    pub fn safe_area(&self) -> Result<(), String> {
        Ok(())
    }

    pub fn system_bars(&self, _: SystemBars) -> Result<(), String> {
        Ok(())
    }
}
