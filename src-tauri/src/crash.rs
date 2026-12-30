//! Une panique arrête l’app sans rien montrer : sa trace attend dans un fichier l’ouverture suivante.

use std::path::{Path, PathBuf};
use std::sync::atomic::{AtomicBool, Ordering};
use std::{fs, io, panic};

pub struct Crash(PathBuf);

impl Crash {
    /// À poser avant tout ce qui peut échouer.
    pub fn watch(folder: &Path) -> io::Result<Self> {
        fs::create_dir_all(folder)?;
        let file = folder.join("crash.txt");
        let trace = file.clone();
        let usual = panic::take_hook();
        panic::set_hook(Box::new(move |crash| {
            let _ = fs::write(&trace, crash.to_string());
            usual(crash);
        }));
        Ok(Self(file))
    }

    /// Rendue une seule fois.
    pub fn take(&self) -> Option<String> {
        let trace = fs::read_to_string(&self.0).ok()?;
        fs::remove_file(&self.0).ok()?;
        Some(trace)
    }
}

/// La base du lecteur ne se lisait plus : l’app est repartie d’une base vide.
pub struct Loss(AtomicBool);

impl Loss {
    pub fn new(happened: bool) -> Self {
        Self(AtomicBool::new(happened))
    }

    /// Dite une seule fois.
    pub fn take(&self) -> bool {
        self.0.swap(false, Ordering::Relaxed)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_crash_is_told_once() {
        let folder = std::env::temp_dir().join(format!("baiboly-crash-{}", std::process::id()));
        let crash = Crash::watch(&folder).unwrap();
        assert_eq!(crash.take(), None);
        let failed = panic::catch_unwind(|| panic!("tapaka"));
        assert!(failed.is_err());
        assert!(crash.take().unwrap().contains("tapaka"));
        assert_eq!(crash.take(), None);
        fs::remove_dir_all(folder).unwrap();
    }
}
