//! Dossier des sources : tout fichier attendu y est, ou l’import s’arrête en le nommant.

use serde::de::DeserializeOwned;
use std::error::Error;
use std::fs;
use std::path::{Path, PathBuf};

pub type Res<T> = Result<T, Box<dyn Error>>;

pub struct Sources<'a>(pub &'a Path);

fn read(path: &Path) -> Res<String> {
    fs::read_to_string(path).map_err(|e| format!("{} : {e}", path.display()).into())
}

fn parsed<T: DeserializeOwned>(path: &Path) -> Res<T> {
    let text = read(path)?;
    serde_json::from_str(&text).map_err(|e| format!("{} : {e}", path.display()).into())
}

impl Sources<'_> {
    pub fn path(&self, name: &str) -> PathBuf {
        self.0.join(name)
    }

    pub fn json<T: DeserializeOwned>(&self, name: &str) -> Res<T> {
        parsed(&self.path(name))
    }

    /// Saisi à la main, à côté des sources.
    pub fn typed(&self, name: &str) -> Res<String> {
        read(&self.path("corrections").join(name))
    }

    pub fn typed_json<T: DeserializeOwned>(&self, name: &str) -> Res<T> {
        parsed(&self.path("corrections").join(name))
    }

    /// Les pages d’un dossier, dans l’ordre de leur nom.
    pub fn pages(&self, folder: &str) -> Res<Vec<String>> {
        let folder = self.path(folder);
        let entries = fs::read_dir(&folder).map_err(|e| format!("{} : {e}", folder.display()))?;
        let mut paths = entries
            .map(|entry| Ok(entry?.path()))
            .collect::<Res<Vec<_>>>()?;
        paths.sort();
        paths.iter().map(|path| read(path)).collect()
    }
}
