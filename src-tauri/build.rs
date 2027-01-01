use brotli::enc::BrotliEncoderParams;
use std::fs;
use std::path::PathBuf;

const PACK: &str = "../content/fihirana.sqlite";
/// Un cinquième du poids ; le dernier cran prend huit fois plus longtemps pour un dixième de mieux.
const QUALITY: i32 = 9;
const QUICK: i32 = 2;
const WINDOW: i32 = 24;

fn fingerprint(bytes: &[u8]) -> String {
    let hash = bytes.iter().fold(0xcbf2_9ce4_8422_2325_u64, |h, b| {
        (h ^ u64::from(*b)).wrapping_mul(0x100_0000_01b3)
    });
    format!("{}-{hash:016x}", bytes.len())
}

fn compress(pack: &[u8]) -> Vec<u8> {
    let is_release = std::env::var("PROFILE").is_ok_and(|profile| profile == "release");
    let params = BrotliEncoderParams {
        quality: if is_release { QUALITY } else { QUICK },
        lgwin: WINDOW,
        size_hint: pack.len(),
        ..Default::default()
    };
    let mut packed = Vec::new();
    brotli::BrotliCompress(&mut &*pack, &mut packed, &params).expect("textes compressés");
    packed
}

fn main() {
    println!("cargo:rerun-if-changed={PACK}");
    let pack = fs::read(PACK).expect("contenu généré par fihirana-import");
    println!("cargo:rustc-env=PACK_FINGERPRINT={}", fingerprint(&pack));
    let out = PathBuf::from(std::env::var_os("OUT_DIR").expect("dossier donné par cargo"));
    let closed = fihirana_seal::close("pack", &compress(&pack));
    fs::write(out.join("fihirana.pack"), closed).expect("dossier de construction");
    tauri_build::build()
}
