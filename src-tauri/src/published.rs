//! Périkopa que l’Église continue de publier après la sortie de l’app.

use crate::document;
use fihirana_core::calendar::Date;
use fihirana_core::lectionary::{DatedDay, NamedReading, merged};
use fihirana_core::model::Book;
use fihirana_core::repository::{RepositoryError, RepositoryResult, Update, UpdateRepository};
use fihirana_sources::fjkm::{self, theme, title};
use fihirana_sources::references::{Reader, respelled};
use serde::Serialize;
use std::time::Duration;

const TIMEOUT: Duration = Duration::from_secs(10);
const READER: &str = "Mozilla/5.0 (Android) offline-reader";

const NEARLY_OVER: i64 = 60;

/// Une fois par semaine, et chaque jour quand les lectures connues s’épuisent.
fn is_due(until: Option<Date>, checked: Option<Date>, today: Date) -> bool {
    let plenty = until.is_some_and(|last| last > today.plus(NEARLY_OVER));
    checked.is_none_or(|last| last.plus(if plenty { 7 } else { 1 }) <= today)
}

#[derive(Serialize)]
pub struct Freshness {
    /// Dernier jour dont l’app connaît les lectures.
    pub until: Option<Date>,
    pub checked: Option<Date>,
    pub due: bool,
}

impl Freshness {
    pub fn new(until: Option<Date>, checked: Option<Date>, today: Date) -> Self {
        Self {
            due: is_due(until, checked, today),
            until,
            checked,
        }
    }
}

fn page(agent: &ureq::Agent, address: &str) -> RepositoryResult<String> {
    let failed = |e: ureq::Error| RepositoryError(e.to_string());
    let mut answer = agent.get(address).call().map_err(failed)?;
    answer.body_mut().read_to_string().map_err(failed)
}

pub fn download(books: &[Book], today: Date) -> RepositoryResult<Vec<DatedDay>> {
    let config = ureq::Agent::config_builder()
        .timeout_global(Some(TIMEOUT))
        .user_agent(READER);
    let agent = ureq::Agent::new_with_config(config.build());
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

pub fn saved(updates: &dyn UpdateRepository, id: &str) -> RepositoryResult<Vec<DatedDay>> {
    let days: Vec<DatedDay> = match updates.update(id)? {
        Some(update) => document::parse(&update.json)?,
        None => Vec::new(),
    };
    Ok(days.into_iter().map(renamed).collect())
}

pub fn save(
    updates: &dyn UpdateRepository,
    id: &str,
    published: Vec<DatedDay>,
    checked: Date,
) -> RepositoryResult<()> {
    let days = merged(saved(updates, id)?, published);
    let json = serde_json::to_string(&days).map_err(|e| RepositoryError(e.to_string()))?;
    updates.save_update(id, &Update { json, checked })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn checks_more_often_when_the_known_readings_run_out() {
        let day = |month, day| Date::new(2026, month, day);
        let (end, checked) = (Some(day(12, 27)), |d| Some(d));
        assert!(is_due(end, None, day(3, 1)));
        assert!(!is_due(end, checked(day(3, 1)), day(3, 7)));
        assert!(is_due(end, checked(day(3, 1)), day(3, 8)));
        assert!(!is_due(end, checked(day(12, 22)), day(12, 22)));
        assert!(is_due(end, checked(day(12, 22)), day(12, 23)));
    }
}
