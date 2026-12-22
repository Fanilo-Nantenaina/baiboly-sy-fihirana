use std::fs;
use std::io;
use std::path::{Path, PathBuf};

const PACK: &[u8] = include_bytes!("../../content/fihirana.sqlite");

/// Calculée à la construction : relire tout le contenu retarderait chaque lancement.
const FINGERPRINT: &str = env!("PACK_FINGERPRINT");

pub fn install(dir: &Path) -> io::Result<PathBuf> {
    fs::create_dir_all(dir)?;
    let pack = dir.join("fihirana.sqlite");
    let marker = dir.join("fihirana.version");
    let current = fs::read_to_string(&marker).unwrap_or_default();
    if current != FINGERPRINT || !pack.exists() {
        let staging = dir.join("fihirana.sqlite.part");
        fs::write(&staging, PACK)?;
        fs::rename(&staging, &pack)?;
        fs::write(&marker, FINGERPRINT)?;
    }
    Ok(pack)
}
