use crate::veiled::{self, Veiling};
use brotli_decompressor::Decompressor;
use fihirana_store::SqliteRepository;
use std::fs::{self, File};
use std::io;
use std::path::{Path, PathBuf};

/// Compressé puis fermé par `build.rs`.
const PACK: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/fihirana.pack"));
const INSTALLED: &str = "fihirana.veiled";
/// Ce que posaient les versions d’avant, lisible par tous.
const PLAIN: &str = "fihirana.sqlite";
const BLOCK: usize = 64 * 1024;

/// Calculée à la construction : relire tout le contenu retarderait chaque lancement.
const FINGERPRINT: &str = env!("PACK_FINGERPRINT");

fn marker(dir: &Path) -> PathBuf {
    dir.join("fihirana.version")
}

/// Le fichier est sur le disque avant que la marque ne le dise.
fn install(dir: &Path) -> io::Result<PathBuf> {
    fs::create_dir_all(dir)?;
    if let Err(error) = fs::remove_file(dir.join(PLAIN))
        && error.kind() != io::ErrorKind::NotFound
    {
        return Err(error);
    }
    let pack = dir.join(INSTALLED);
    let current = fs::read_to_string(marker(dir)).unwrap_or_default();
    if current != FINGERPRINT || !pack.exists() {
        let staging = dir.join("fihirana.part");
        let packed = fihirana_seal::open("pack", PACK).ok_or(io::ErrorKind::InvalidData)?;
        let file = File::create(&staging)?;
        let mut veiling = Veiling::new(&file, FINGERPRINT)?;
        io::copy(&mut Decompressor::new(&packed[..], BLOCK), &mut veiling)?;
        file.sync_all()?;
        fs::rename(&staging, &pack)?;
        fs::write(marker(dir), FINGERPRINT)?;
    }
    Ok(pack)
}

/// Un contenu abîmé se pose de nouveau, une fois, depuis l’app elle-même.
pub fn open(dir: &Path) -> Result<SqliteRepository, Box<dyn std::error::Error>> {
    let opened = |pack: PathBuf| SqliteRepository::with(veiled::connect(&pack)?);
    if let Ok(repository) = opened(install(dir)?) {
        return Ok(repository);
    }
    fs::remove_file(marker(dir))?;
    Ok(opened(install(dir)?)?)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_damaged_pack_is_put_back() {
        let dir = std::env::temp_dir().join(format!("baiboly-pack-{}", std::process::id()));
        drop(open(&dir).unwrap());
        let pack = dir.join(INSTALLED);
        let length = fs::metadata(&pack).unwrap().len();
        assert!(length > PACK.len() as u64);
        fs::write(&pack, "coupé").unwrap();
        drop(open(&dir).unwrap());
        assert_eq!(fs::metadata(&pack).unwrap().len(), length);
        fs::remove_dir_all(dir).unwrap();
    }

    /// Chaque base SQLite commence par ces mots, et garde ses textes tels quels.
    #[test]
    fn nothing_installed_can_be_read() {
        let dir = std::env::temp_dir().join(format!("baiboly-veil-{}", std::process::id()));
        fs::create_dir_all(&dir).unwrap();
        fs::write(dir.join(PLAIN), "SQLite format 3").unwrap();
        drop(open(&dir).unwrap());
        assert!(!dir.join(PLAIN).exists());
        for file in fs::read_dir(&dir).unwrap() {
            let bytes = fs::read(file.unwrap().path()).unwrap();
            for word in ["SQLite format 3", "Andriamanitra", "CREATE TABLE"] {
                let found = bytes.windows(word.len()).any(|it| it == word.as_bytes());
                assert!(!found, "{word}");
            }
        }
        fs::remove_dir_all(dir).unwrap();
    }
}
