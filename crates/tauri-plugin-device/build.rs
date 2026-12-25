const COMMANDS: &[&str] = &[
    "share",
    "share_image",
    "set_reminders",
    "allow_notifications",
    "keep_awake",
    "system_bars",
    "safe_area",
    "take_destination",
];

fn main() {
    tauri_plugin::Builder::new(COMMANDS)
        .android_path("android")
        .build();
}
