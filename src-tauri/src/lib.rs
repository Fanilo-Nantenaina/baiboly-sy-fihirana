mod commands;
mod library;
mod pack;

use fihirana_store::{SqlitePlans, SqliteRepository, SqliteShelf};
use library::Library;
use std::sync::Mutex;
use tauri::Manager;

type Services = (Library, SqliteShelf, SqlitePlans);

fn open_services(app: &tauri::App) -> Result<Services, Box<dyn std::error::Error>> {
    let data = app.path().app_data_dir()?;
    let repository = SqliteRepository::open(&pack::install(&data)?)?;
    let user = data.join("user.sqlite");
    let shelf = SqliteShelf::open(&user)?;
    let plans = SqlitePlans::open(&user)?;
    Ok((Library::new(Box::new(repository))?, shelf, plans))
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_device::init())
        .setup(|app| {
            let (library, shelf, plans) = open_services(app)?;
            app.manage(Mutex::new(library));
            app.manage(Mutex::new(shelf));
            app.manage(Mutex::new(plans));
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
            commands::plan::plan,
            commands::plan::preview_plan,
            commands::plan::start_plan,
            commands::plan::mark_plan_step,
            commands::plan::stop_plan,
        ])
        .run(tauri::generate_context!())
        .expect("échec du lancement de l’application");
}
