use crate::models::{Document, Reminders, SharedText, SystemBars};
use serde::de::DeserializeOwned;
use serde::{Deserialize, Serialize};
use std::path::Path;
use tauri::plugin::{PluginApi, PluginHandle};
use tauri::{AppHandle, Runtime};

#[cfg(target_os = "android")]
const PLUGIN_IDENTIFIER: &str = "mg.fihirana.device";

#[derive(Serialize)]
struct KeepAwake {
    enabled: bool,
}

#[derive(Serialize)]
struct Agenda {
    days: String,
    verses: String,
}

#[derive(Serialize)]
struct Target<'a> {
    path: &'a Path,
}

#[derive(Deserialize)]
struct Outcome {
    done: bool,
}

#[derive(Deserialize)]
struct Launch {
    destination: Option<String>,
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
        self.run::<()>("share", shared).map(|()| true)
    }

    pub fn share_image(&self, image: Document) -> Result<bool, String> {
        self.run::<()>("shareImage", image).map(|()| true)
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

    /// Copie le fichier vers l’emplacement choisi ; `false` si l’utilisateur annule.
    pub fn save_document(&self, document: Document) -> Result<bool, String> {
        self.run::<Outcome>("saveDocument", document)
            .map(|outcome| outcome.done)
    }

    /// Copie le document choisi vers `path` ; `false` si l’utilisateur annule.
    pub fn open_document(&self, path: &Path) -> Result<bool, String> {
        self.run::<Outcome>("openDocument", Target { path })
            .map(|outcome| outcome.done)
    }

    /// `true` si la version est posée et n’attend qu’un redémarrage ; sinon, l’installateur du
    /// système s’est ouvert.
    pub fn install(&self, path: &Path) -> Result<bool, String> {
        self.run::<Outcome>("install", Target { path })
            .map(|outcome| outcome.done)
    }

    /// L’app s’est affichée : la version posée est gardée.
    pub fn confirm_engine(&self) -> Result<(), String> {
        self.run::<Outcome>("confirmEngine", ()).map(|_| ())
    }

    pub fn restart(&self) -> Result<(), String> {
        self.run("restart", ())
    }

    pub fn publish_agenda(&self, days: String, verses: String) -> Result<(), String> {
        self.run("publishAgenda", Agenda { days, verses })
    }

    pub fn set_reminders(&self, reminders: Reminders) -> Result<(), String> {
        self.run("setReminders", reminders)
    }

    /// Demande l’autorisation si le système l’exige ; `false` si elle est refusée.
    pub fn allow_notifications(&self) -> Result<bool, String> {
        self.run::<Outcome>("allowNotifications", ())
            .map(|outcome| outcome.done)
    }

    pub fn take_destination(&self) -> Result<Option<String>, String> {
        self.run::<Launch>("takeDestination", ())
            .map(|launch| launch.destination)
    }

    fn run<T: DeserializeOwned>(
        &self,
        command: &str,
        payload: impl Serialize,
    ) -> Result<T, String> {
        self.0
            .run_mobile_plugin::<T>(command, payload)
            .map_err(|e| e.to_string())
    }
}
