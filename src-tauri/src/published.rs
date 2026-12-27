//! Lectures publiées en ligne par la FJKM, gardées à côté du contenu de l’app.

use crate::http;
use fihirana_core::calendar::Date;
use fihirana_core::lectionary::{DatedDay, NamedReading, merged};
use fihirana_core::model::Book;
use fihirana_core::repository::{RepositoryError, RepositoryResult, Update, UpdateRepository};
use fihirana_library::{PublishedReadings, document};
use fihirana_sources::fjkm::{self, theme, title};
use fihirana_sources::references::{Reader, respelled};

fn page(agent: &ureq::Agent, address: &str) -> RepositoryResult<String> {
    let failed = |e: ureq::Error| RepositoryError(e.to_string());
    let mut answer = agent.get(address).call().map_err(failed)?;
    answer.body_mut().read_to_string().map_err(failed)
}

pub fn download(books: &[Book], today: Date) -> RepositoryResult<Vec<DatedDay>> {
    let agent = http::pages();
    fjkm::published(&Reader::new(books), today, |address| page(&agent, address))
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
    fn days(&self, document: &str) -> RepositoryResult<Vec<DatedDay>> {
        let days: Vec<DatedDay> = match self.0.update(document)? {
            Some(update) => document::parse(&update.json)?,
            None => Vec::new(),
        };
        Ok(days.into_iter().map(renamed).collect())
    }

    fn checked(&self, document: &str) -> RepositoryResult<Option<Date>> {
        Ok(self.0.update(document)?.map(|update| update.checked))
    }

    fn keep(&self, document: &str, days: Vec<DatedDay>, checked: Date) -> RepositoryResult<()> {
        let days = merged(self.days(document)?, days);
        let json = serde_json::to_string(&days).map_err(|e| RepositoryError(e.to_string()))?;
        self.0.save_update(document, &Update { json, checked })
    }
}
