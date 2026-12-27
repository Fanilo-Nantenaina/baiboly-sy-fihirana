//! Périkopa que l’Église continue de publier après la sortie de l’app.

use fihirana_core::calendar::Date;
use fihirana_core::lectionary::DatedDay;
use fihirana_core::repository::RepositoryResult;
use serde::Serialize;

const NEARLY_OVER: i64 = 60;

pub trait PublishedReadings {
    fn days(&self, document: &str) -> RepositoryResult<Vec<DatedDay>>;
    /// Dernier jour où l’app est allée voir.
    fn checked(&self, document: &str) -> RepositoryResult<Option<Date>>;
    fn keep(&self, document: &str, days: Vec<DatedDay>, checked: Date) -> RepositoryResult<()>;
}

/// Là où les lectures n’arrivent qu’avec l’app elle-même.
pub struct NothingPublished;

impl PublishedReadings for NothingPublished {
    fn days(&self, _: &str) -> RepositoryResult<Vec<DatedDay>> {
        Ok(Vec::new())
    }

    fn checked(&self, _: &str) -> RepositoryResult<Option<Date>> {
        Ok(None)
    }

    fn keep(&self, _: &str, _: Vec<DatedDay>, _: Date) -> RepositoryResult<()> {
        Ok(())
    }
}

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
