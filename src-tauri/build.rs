fn main() {
    println!("cargo:rerun-if-changed=../content/fihirana.sqlite");
    tauri_build::build()
}
