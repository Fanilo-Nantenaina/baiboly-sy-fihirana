mod commands;
mod library;
mod pack;

use fihirana_store::{SqliteRepository, SqliteShelf};
use library::Library;
use std::sync::Mutex;
use tauri::Manager;

fn open_services(app: &tauri::App) -> Result<(Library, SqliteShelf), Box<dyn std::error::Error>> {
    let data = app.path().app_data_dir()?;
    let repository = SqliteRepository::open(&pack::install(&data)?)?;
    let shelf = SqliteShelf::open(&data.join("user.sqlite"))?;
    Ok((Library::new(Box::new(repository))?, shelf))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_device::init())
        .setup(|app| {
            let (library, shelf) = open_services(app)?;
            app.manage(Mutex::new(library));
            app.manage(Mutex::new(shelf));
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::content::profile,
            commands::content::ask,
            commands::content::related,
            commands::content::quote_verses,
            commands::content::quote_hymn,
            commands::content::books,
            commands::content::hymnals,
            commands::content::hymn_index,
            commands::content::sunday,
            commands::content::liturgy,
            commands::shelf::shelf,
            commands::shelf::set_favorite,
            commands::shelf::record,
            commands::shelf::clear_history,
            commands::shelf::create_collection,
            commands::shelf::save_collection,
            commands::shelf::delete_collection,
        ])
        .run(tauri::generate_context!())
        .expect("échec du lancement de l’application");
}
