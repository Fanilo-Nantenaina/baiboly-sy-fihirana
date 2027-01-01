//! Lectures publiées en ligne par la FJKM, gardées à côté du contenu de l’app.

use crate::http;
use fihirana_core::calendar::Date;
use fihirana_core::devotion::Devotion;
use fihirana_core::failure::Failure;
use fihirana_core::lectionary::{DatedDay, NamedReading, merged};
use fihirana_core::model::Book;
use fihirana_core::repository::{RepositoryResult, Update, UpdateRepository};
use fihirana_library::{PublishedReadings, document};
use fihirana_sources::fjkm::{self, devotion, theme, title};
use fihirana_sources::references::{Reader, respelled};

fn page(agent: &ureq::Agent, address: &str) -> RepositoryResult<String> {
    let mut answer = agent.get(address).call().map_err(Failure::network)?;
    let text = answer.body_mut().read_to_string();
    text.map_err(Failure::network)
}

pub fn download(books: &[Book], today: Date) -> RepositoryResult<Vec<DatedDay>> {
    let agent = http::pages();
    let days = fjkm::published(&Reader::new(books), today, |address| page(&agent, address))?;
    if days.is_empty() {
        return Err(Failure::network(
            "aucun jour reconnu dans les pages de la FJKM",
        ));
    }
    Ok(days)
}

pub fn latest_devotion(books: &[Book], today: Date) -> RepositoryResult<Devotion> {
    let agent = http::pages();
    let latest = devotion::latest(&Reader::new(books), today, |address| page(&agent, address))?;
    latest.ok_or_else(|| Failure::network("aucune méditation reconnue dans la page de la FJKM"))
}

/// Les jours lus par une version antérieure gardent leur titre abrégé, leur thème en capitales et
/// leurs références écrites avec des points.
fn renamed(mut day: DatedDay) -> DatedDay {
    for NamedReading { reading, .. } in &mut day.readings {
        reading.reference = respelled(&reading.reference);
    }
    DatedDay {
        name: title::read(&day.name).name,
        theme: day.theme.as_deref().map(theme::read),
        ..day
    }
}

pub struct SavedReadings<U>(pub U);

impl<U: UpdateRepository> PublishedReadings for SavedReadings<U> {
    /// Un enregistrement illisible vaut un enregistrement absent : le prochain le remplacera.
    fn days(&self, document: &str) -> RepositoryResult<Vec<DatedDay>> {
        let update = self.0.update(document)?;
        let days = update.and_then(|update| document::parse::<Vec<DatedDay>>(&update.json).ok());
        Ok(days.into_iter().flatten().map(renamed).collect())
    }

    fn checked(&self, document: &str) -> RepositoryResult<Option<Date>> {
        Ok(self.0.update(document)?.map(|update| update.checked))
    }

    fn keep(&self, document: &str, days: Vec<DatedDay>, checked: Date) -> RepositoryResult<()> {
        let days = merged(self.days(document)?, days);
        let json = serde_json::to_string(&days).map_err(Failure::storage)?;
        self.0.save_update(document, &Update { json, checked })
    }
}
