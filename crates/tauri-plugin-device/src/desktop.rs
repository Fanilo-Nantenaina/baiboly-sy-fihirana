use crate::models::{Document, Reminders, SharedText, SystemBars};
use rfd::FileDialog;
use serde::de::DeserializeOwned;
use std::fs;
use std::marker::PhantomData;
use std::path::Path;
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

    /// Sans menu de partage, l’image s’enregistre.
    pub fn share_image(&self, image: Document) -> Result<bool, String> {
        self.save_document(image)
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

    /// Copie le fichier vers l’emplacement choisi ; `false` si l’utilisateur annule.
    pub fn save_document(&self, document: Document) -> Result<bool, String> {
        match FileDialog::new().set_file_name(document.name).save_file() {
            Some(target) => fs::copy(document.path, target)
                .map(|_| true)
                .map_err(|e| e.to_string()),
            None => Ok(false),
        }
    }

    /// Copie le document choisi vers `path` ; `false` si l’utilisateur annule.
    pub fn open_document(&self, path: &Path) -> Result<bool, String> {
        match FileDialog::new().pick_file() {
            Some(source) => fs::copy(source, path)
                .map(|_| true)
                .map_err(|e| e.to_string()),
            None => Ok(false),
        }
    }

    pub fn install(&self, _: &Path) -> Result<bool, String> {
        Ok(false)
    }

    pub fn confirm_engine(&self) -> Result<(), String> {
        Ok(())
    }

    pub fn restart(&self) -> Result<(), String> {
        Ok(())
    }

    pub fn publish_agenda(&self, _: String, _: String) -> Result<(), String> {
        Ok(())
    }

    pub fn set_reminders(&self, _: Reminders) -> Result<(), String> {
        Ok(())
    }

    pub fn allow_notifications(&self) -> Result<bool, String> {
        Ok(false)
    }

    pub fn take_destination(&self) -> Result<Option<String>, String> {
        Ok(None)
    }
}
