use crate::app::App;
use fihirana_core::annotations::AnnotationRepository;
use fihirana_core::failure::Failure;
use fihirana_core::plan::PlanRepository;
use fihirana_core::repository::RepositoryResult;
use fihirana_core::shelf::ShelfRepository;
use serde::Serialize;
use serde::de::DeserializeOwned;
use serde_json::{Map, Value};

pub struct Arguments(pub Map<String, Value>);

impl Arguments {
    /// Un argument absent vaut `null`.
    fn take<T: DeserializeOwned>(&mut self, name: &str) -> RepositoryResult<T> {
        let value = self.0.remove(name).unwrap_or_default();
        serde_json::from_value(value).map_err(|e| Failure::request(format!("{name} : {e}")))
    }
}

fn json(value: impl Serialize) -> RepositoryResult<String> {
    serde_json::to_string(&value).map_err(Failure::content)
}

/// Les mêmes noms et les mêmes arguments que les commandes Tauri.
pub fn answer(app: &mut App, command: &str, mut args: Arguments) -> RepositoryResult<String> {
    match command {
        "profiles" => return json(fihirana_library::profiles(&app.contents())?),
        "choose_profile" => {
            let church: Option<String> = args.take("id")?;
            let church = church.as_deref();
            return json(app.opened(church)?.0.choose(church.unwrap_or_default())?);
        }
        "parts_in_order_of_use" => {
            let sources = app.opened(None)?.0.profile().sources();
            return json(app.shelves.in_order_of_use(&sources));
        }
        // Les lectures publiées après coup arrivent avec les mises à jour du site.
        "readings_freshness" | "update_readings" | "publish_agenda" => return json(()),
        // La page a déjà vu la panne ; des données illisibles, le travailleur le dit.
        "last_crash" | "belongings_lost" => return json(()),
        _ => (),
    }
    let (library, kept) = app.opened(None)?;
    let mut text = |name: &str| args.take::<String>(name);
    match command {
        "related" => json(library.related(&text("input")?)?),
        "prayers" => json(library.prayers(&text("church")?)?),
        "quote_prayer" => json(library.quote_prayer(&text("church")?, &text("id")?)?),
        "rite" => json(library.rite(&text("id")?)?),
        "hymn_index" => json(library.hymn_index(&text("hymnal")?)?),
        "books" => json(library.books()),
        "hymnals" => json(library.hymnals()?),
        "liturgy" => json(library.liturgy()),
        "ask" => {
            let scope: Option<_> = args.take("scope")?;
            let input: String = args.take("input")?;
            json(library.ask(&input, scope.unwrap_or_default())?)
        }
        "more_hits" => {
            let input: String = args.take("input")?;
            let (from, to) = (args.take("from")?, args.take("to")?);
            json(library.more_hits(&input, args.take("kind")?, from, to)?)
        }
        "celebrations" => {
            let input: String = args.take("input")?;
            json(library.celebrations(&input, args.take("from")?, args.take("setting")?))
        }
        "suggestions" => json(library.suggestions(args.take("date")?, args.take("hour")?)?),
        "quote_verses" => json(library.quote_verses(&args.take::<Vec<_>>("selection")?)?),
        "quote_hymn" => {
            let hymnal: String = args.take("hymnal")?;
            json(library.quote_hymn(&hymnal, args.take("number")?)?)
        }
        "hymn_themes" => json(library.themes(args.take("from")?, args.take("setting")?)?),
        "lectionary_years" => {
            json(library.lectionary_years(args.take("today")?, args.take("setting")?))
        }
        "lectionary_year" => {
            json(library.lectionary_year(args.take("year")?, args.take("setting")?))
        }
        "sunday" => {
            let (from, direction) = (args.take("from")?, args.take("direction")?);
            json(library.sunday(from, direction, args.take("setting")?)?)
        }
        "month" => {
            let (year, month) = (args.take("year")?, args.take("month")?);
            json(library.month(year, month, args.take("setting")?))
        }
        "daily_verse" => json(library.daily_verse(args.take("date")?)?),
        "shelf" => json(library.renewed(kept.shelf()?)?),
        "set_favorite" => json(kept.set_favorite(&args.take("entry")?, args.take("favorite")?)?),
        "record" => json(kept.record(&args.take("entry")?)?),
        "clear_history" => json(kept.clear_history()?),
        "create_collection" => {
            let entries: Vec<_> = args.take("entries")?;
            json(kept.create_collection(&args.take::<String>("name")?, &entries)?)
        }
        "save_collection" => json(kept.save_collection(&args.take("collection")?)?),
        "delete_collection" => json(kept.delete_collection(args.take("id")?)?),
        "plan" => {
            let today = args.take("today")?;
            json(kept.plan()?.map(|plan| plan.progress(today)))
        }
        "preview_plan" => {
            let draft = library.draft_plan(&args.take("spec")?)?;
            json(draft.preview(args.take("today")?))
        }
        "start_plan" => {
            let draft = library.draft_plan(&args.take("spec")?)?;
            json(kept.start(&draft, args.take("today")?)?)
        }
        "mark_plan_step" => json(kept.mark(args.take("step")?, args.take("done")?)?),
        "stop_plan" => json(kept.stop()?),
        "annotations" => json(library.annotated(kept.annotations()?)?),
        "set_color" => {
            let selection: Vec<_> = args.take("selection")?;
            json(kept.set_color(&selection, args.take("color")?)?)
        }
        "set_note" => {
            let note: String = args.take("note")?;
            json(kept.set_note(&args.take("verse")?, &note)?)
        }
        _ => Err(Failure::request(format!("commande inconnue : {command}"))),
    }
}
