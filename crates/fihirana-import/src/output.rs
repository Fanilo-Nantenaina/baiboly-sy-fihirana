//! Dossier du contenu : un fichier lisible par document, dont le pack reprend les mêmes textes.

use crate::sources::Res;
use serde::Serialize;
use std::fs;
use std::path::{Path, PathBuf};

pub struct Output<'a> {
    folder: &'a Path,
    pub documents: Vec<(String, String)>,
}

impl<'a> Output<'a> {
    pub fn new(folder: &'a Path) -> Self {
        Self {
            folder,
            documents: Vec::new(),
        }
    }

    pub fn path(&self, name: &str) -> PathBuf {
        self.folder.join(name)
    }

    pub fn json(&self, name: &str, value: &impl Serialize) -> Res<()> {
        let path = self.path(&format!("{name}.json"));
        fs::create_dir_all(path.parent().expect("chemin avec parent"))?;
        fs::write(path, serde_json::to_string_pretty(value)?)?;
        Ok(())
    }

    pub fn document(&mut self, id: &str, value: &impl Serialize) -> Res<()> {
        self.json(id, value)?;
        let json = serde_json::to_string(value)?;
        self.documents.push((id.into(), json));
        Ok(())
    }
}
