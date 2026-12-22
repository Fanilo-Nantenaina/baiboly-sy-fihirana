use std::fs;

const PACK: &str = "../content/fihirana.sqlite";

fn fingerprint(bytes: &[u8]) -> String {
    let hash = bytes.iter().fold(0xcbf2_9ce4_8422_2325_u64, |h, b| {
        (h ^ u64::from(*b)).wrapping_mul(0x100_0000_01b3)
    });
    format!("{}-{hash:016x}", bytes.len())
}

fn main() {
    println!("cargo:rerun-if-changed={PACK}");
    let pack = fs::read(PACK).expect("contenu généré par fihirana-import");
    println!("cargo:rustc-env=PACK_FINGERPRINT={}", fingerprint(&pack));
    println!("cargo:rerun-if-changed=../content/fihirana.sqlite");
    tauri_build::build()
}
