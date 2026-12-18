use std::fs;
use std::io;
use std::path::{Path, PathBuf};

const PACK: &[u8] = include_bytes!("../../content/fihirana.sqlite");

fn fingerprint(bytes: &[u8]) -> String {
    let hash = bytes
        .iter()
        .fold(0xcbf2_9ce4_8422_2325_u64, |h, b| (h ^ u64::from(*b)).wrapping_mul(0x100_0000_01b3));
    format!("{}-{hash:016x}", bytes.len())
}

pub fn install(dir: &Path) -> io::Result<PathBuf> {
    fs::create_dir_all(dir)?;
    let pack = dir.join("fihirana.sqlite");
    let marker = dir.join("fihirana.version");
    let expected = fingerprint(PACK);
    let current = fs::read_to_string(&marker).unwrap_or_default();
    if current != expected || !pack.exists() {
        let staging = dir.join("fihirana.sqlite.part");
        fs::write(&staging, PACK)?;
        fs::rename(&staging, &pack)?;
        fs::write(&marker, expected)?;
    }
    Ok(pack)
}
