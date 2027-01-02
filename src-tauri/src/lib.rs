mod commands;
mod crash;
mod http;
mod outside;
mod pack;
mod published;
mod updates;
mod veiled;

use crash::{Crash, Loss};
use fihirana_library::Library;
use fihirana_store::{
    SqliteAnnotations, SqlitePlans, SqliteShelf, SqliteUpdates, set_aside_if_broken,
};
use published::SavedReadings;
use std::sync::Mutex;
use tauri::{Manager, WebviewWindowBuilder};
use updates::Updates;

type Services = (Library, SqliteShelf, SqlitePlans, SqliteAnnotations);

fn open_services(app: &tauri::App) -> Result<Services, Box<dyn std::error::Error>> {
    let data = app.path().app_data_dir()?;
    let repository = pack::open(&data)?;
    let user = data.join("user.sqlite");
    app.manage(Loss::new(set_aside_if_broken(&user)?.is_some()));
    Ok((
        Library::new(
            Box::new(repository),
            Box::new(SavedReadings(SqliteUpdates::open(&user)?)),
            None,
        )?,
        SqliteShelf::open(&user)?,
        SqlitePlans::open(&user)?,
        SqliteAnnotations::open(&user)?,
    ))
}

/// Une fois les services prêts : l’interface les interroge dès qu’elle s’affiche.
fn open_windows(app: &tauri::App) -> tauri::Result<()> {
    let waiting = app.config().app.windows.iter().filter(|it| !it.create);
    for window in waiting {
        let handle = app.handle().clone();
        WebviewWindowBuilder::from_config(app, window)?
            .on_navigation(move |address| {
                let is_outside = outside::is_outside(address);
                if is_outside {
                    outside::open(&handle, address);
                }
                !is_outside
            })
            .build()?;
    }
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_device::init())
        .setup(|app| {
            app.manage(Crash::watch(&app.path().app_data_dir()?)?);
            let (library, shelf, plans, annotations) = open_services(app)?;
            app.manage(Mutex::new(library));
            app.manage(Mutex::new(shelf));
            app.manage(Mutex::new(plans));
            app.manage(Mutex::new(annotations));
            app.manage(Updates::new(
                app.path().app_cache_dir()?.join("updates"),
                app.package_info().version.clone(),
            ));
            open_windows(app)?;
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            commands::church::profiles,
            commands::church::choose_profile,
            commands::church::readings_freshness,
            commands::church::update_readings,
            commands::church::latest_devotion,
            commands::content::ask,
            commands::content::more_hits,
            commands::content::related,
            commands::content::celebrations,
            commands::content::suggestions,
            commands::content::quote_verses,
            commands::content::quote_hymn,
            commands::content::prayers,
            commands::content::quote_prayer,
            commands::content::books,
            commands::content::hymnals,
            commands::content::hymn_index,
            commands::content::sunday,
            commands::content::hymn_themes,
            commands::content::lectionary_years,
            commands::content::lectionary_year,
            commands::content::month,
            commands::content::daily_verse,
            commands::content::liturgy,
            commands::content::rite,
            commands::annotations::annotations,
            commands::annotations::set_color,
            commands::annotations::set_note,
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
            commands::backup::save_backup,
            commands::backup::choose_backup,
            commands::backup::restore_backup,
            commands::agenda::publish_agenda,
            commands::crash::last_crash,
            commands::crash::belongings_lost,
            commands::updates::check_update,
            commands::updates::download_update,
            commands::updates::stop_update,
            commands::updates::install_update,
            commands::updates::confirm_update,
            commands::updates::restart_updated,
        ])
        .run(tauri::generate_context!())
        .expect("échec du lancement de l’application");
}

#[cfg(test)]
mod tests {
    #[test]
    fn no_window_opens_before_the_services() {
        let config: serde_json::Value =
            serde_json::from_str(include_str!("../tauri.conf.json")).unwrap();
        let windows = config["app"]["windows"].as_array().unwrap();
        assert!(!windows.is_empty());
        assert!(windows.iter().all(|window| window["create"] == false));
    }
}
