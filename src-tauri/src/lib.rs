mod commands;
mod library;
mod pack;

use fihirana_store::SqliteRepository;
use library::Library;
use std::sync::Mutex;
use tauri::Manager;

fn open_library(app: &tauri::App) -> Result<Library, Box<dyn std::error::Error>> {
    let path = pack::install(&app.path().app_data_dir()?)?;
    let repository = SqliteRepository::open(&path)?;
    Ok(Library::new(Box::new(repository))?)
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let library = open_library(app)?;
            app.manage(Mutex::new(library));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::ask,
            commands::books,
            commands::chapter,
            commands::hymnals,
            commands::hymn_index,
            commands::hymn,
            commands::sunday,
            commands::liturgy,
        ])
        .run(tauri::generate_context!())
        .expect("échec du lancement de l’application");
}
