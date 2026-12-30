//! Nouvelles versions de l’app, publiées sur GitHub avec leur APK.

mod download;
mod release;

use crate::http;
use download::{Download, length, part_of};
use release::Release;
use semver::Version;
use serde::Serialize;
use std::fs;
use std::io;
use std::path::PathBuf;
use std::sync::Mutex;
use std::sync::atomic::{AtomicBool, Ordering};

#[derive(Serialize)]
pub struct Offer {
    version: String,
    notes: String,
    size: u64,
    /// Octets déjà reçus.
    received: u64,
    /// Reçu en entier et vérifié : il ne reste qu’à installer.
    ready: bool,
}

pub struct Updates {
    folder: PathBuf,
    current: Version,
    found: Mutex<Option<Release>>,
    stopped: AtomicBool,
    /// Deux téléchargements écriraient dans le même fichier.
    downloading: Mutex<()>,
}

impl Updates {
    pub fn new(folder: PathBuf, current: Version) -> Self {
        Self {
            folder,
            current,
            found: Mutex::new(None),
            stopped: AtomicBool::new(false),
            downloading: Mutex::new(()),
        }
    }

    pub fn check(&self) -> io::Result<Option<Offer>> {
        let found = release::latest(&http::pages(), &self.current)?;
        self.clear(found.as_ref());
        let offer = found.as_ref().map(|release| self.offer(release));
        *self.found.lock().map_err(poisoned)? = found;
        Ok(offer)
    }

    /// `false` si l’on a renoncé en route.
    pub fn download(&self, progress: &dyn Fn(u64)) -> io::Result<bool> {
        let release = self.release()?;
        let _alone = self.downloading.lock().map_err(poisoned)?;
        if self.offer(&release).ready {
            return Ok(true);
        }
        self.stopped.store(false, Ordering::Relaxed);
        fs::create_dir_all(&self.folder)?;
        Download {
            package: &release.package,
            path: &self.path(&release),
            stopped: &self.stopped,
            progress,
        }
        .run()
    }

    pub fn stop(&self) {
        self.stopped.store(true, Ordering::Relaxed);
    }

    pub fn package(&self) -> io::Result<PathBuf> {
        Ok(self.path(&self.release()?))
    }

    fn release(&self) -> io::Result<Release> {
        let found = self.found.lock().map_err(poisoned)?;
        found.clone().ok_or(io::ErrorKind::NotFound.into())
    }

    fn path(&self, release: &Release) -> PathBuf {
        self.folder.join(format!("{}.apk", release.version))
    }

    fn offer(&self, release: &Release) -> Offer {
        let (path, size) = (self.path(release), release.package.size);
        let ready = length(&path) == size;
        Offer {
            version: release.version.to_string(),
            notes: release.notes.clone(),
            size,
            received: if ready { size } else { length(&part_of(&path)) },
            ready,
        }
    }

    /// Ne garde que ce qui sert encore : une version installée laisse son fichier derrière elle.
    fn clear(&self, found: Option<&Release>) {
        let kept = found.map(|release| self.path(release));
        for file in fs::read_dir(&self.folder).into_iter().flatten().flatten() {
            let path = file.path();
            if kept
                .as_ref()
                .is_none_or(|k| path != *k && path != part_of(k))
            {
                let _ = fs::remove_file(path);
            }
        }
    }
}

fn poisoned<T>(_: std::sync::PoisonError<T>) -> io::Error {
    io::Error::other("état des mises à jour indisponible")
}
