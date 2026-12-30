use brotli_decompressor::Decompressor;
use fihirana_store::SqliteRepository;
use std::fs::{self, File};
use std::io;
use std::path::{Path, PathBuf};

/// Compressé par `build.rs`.
const PACK: &[u8] = include_bytes!(concat!(env!("OUT_DIR"), "/fihirana.sqlite.br"));
const BLOCK: usize = 64 * 1024;

/// Calculée à la construction : relire tout le contenu retarderait chaque lancement.
const FINGERPRINT: &str = env!("PACK_FINGERPRINT");

fn marker(dir: &Path) -> PathBuf {
    dir.join("fihirana.version")
}

/// Le fichier est sur le disque avant que la marque ne le dise.
fn install(dir: &Path) -> io::Result<PathBuf> {
    fs::create_dir_all(dir)?;
    let pack = dir.join("fihirana.sqlite");
    let current = fs::read_to_string(marker(dir)).unwrap_or_default();
    if current != FINGERPRINT || !pack.exists() {
        let staging = dir.join("fihirana.sqlite.part");
        let mut file = File::create(&staging)?;
        io::copy(&mut Decompressor::new(PACK, BLOCK), &mut file)?;
        file.sync_all()?;
        fs::rename(&staging, &pack)?;
        fs::write(marker(dir), FINGERPRINT)?;
    }
    Ok(pack)
}

/// Un contenu abîmé se pose de nouveau, une fois, depuis l’app elle-même.
pub fn open(dir: &Path) -> Result<SqliteRepository, Box<dyn std::error::Error>> {
    let opened = |pack: PathBuf| SqliteRepository::open(&pack);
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
        let pack = dir.join("fihirana.sqlite");
        let length = fs::metadata(&pack).unwrap().len();
        assert!(length > PACK.len() as u64);
        fs::write(&pack, "coupé").unwrap();
        drop(open(&dir).unwrap());
        assert_eq!(fs::metadata(&pack).unwrap().len(), length);
        fs::remove_dir_all(dir).unwrap();
    }
}
