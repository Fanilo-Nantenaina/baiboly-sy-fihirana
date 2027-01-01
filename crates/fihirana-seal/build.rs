use sha2::{Digest, Sha256};
use std::path::PathBuf;
use std::{env, fs};

/// Celle des versions publiées, absente de Git ; `scripts/seal.mjs` lit les mêmes fichiers.
const PRIVATE: &str = "../../seal.key";
const TRIAL: &str = "trial.key";
const LENGTH: usize = 32;

fn main() {
    println!("cargo:rerun-if-changed={PRIVATE}");
    println!("cargo:rerun-if-changed={TRIAL}");
    let key = fs::read(PRIVATE)
        .or_else(|_| fs::read(TRIAL))
        .expect("clé des textes");
    assert_eq!(key.len(), LENGTH, "une clé fait {LENGTH} octets");
    // La clé n’est nulle part d’un seul tenant dans l’app construite.
    let mask: [u8; LENGTH] = Sha256::digest([&key[..], b"mask"].concat()).into();
    let masked: Vec<u8> = key
        .iter()
        .zip(mask)
        .map(|(byte, mask)| byte ^ mask)
        .collect();
    let out = PathBuf::from(env::var_os("OUT_DIR").expect("dossier donné par cargo"));
    let code = format!(
        "static MASK: [u8; {LENGTH}] = {mask:?};\nstatic MASKED: [u8; {LENGTH}] = {masked:?};\n"
    );
    fs::write(out.join("key.rs"), code).expect("dossier de construction");
}
