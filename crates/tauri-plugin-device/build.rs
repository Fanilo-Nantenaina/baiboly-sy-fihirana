const COMMANDS: &[&str] = &["share", "keep_awake", "system_bars", "safe_area"];

fn main() {
    tauri_plugin::Builder::new(COMMANDS)
        .android_path("android")
        .build();
}
