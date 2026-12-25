//! Chants proposés pour les lectures d’une Église qui n’en publie pas.

use crate::echoes::EchoRepository;
use crate::lectionary::{DayReadings, Reading};
use crate::reference;
use crate::related::{Pairings, hymns_for};
use crate::repository::{ContentRepository, RepositoryResult};
use crate::shelf::Entry;

const PROPOSED: usize = 5;

/// Une liste par lecture ; vide dès que l’Église a choisi des chants pour ce jour.
pub fn for_day(
    store: &dyn ContentRepository,
    echoes: &dyn EchoRepository,
    pairings: &Pairings,
    default_hymnal: &str,
    day: &DayReadings,
) -> RepositoryResult<Vec<Vec<Entry>>> {
    let chosen = |r: &Reading| !r.hymns.is_empty() || !r.hymn_ranges.is_empty();
    if day.readings.iter().any(|r| chosen(&r.reading)) {
        return Ok(Vec::new());
    }
    day.readings
        .iter()
        .map(|named| {
            let ranges = reference::parse(&named.reading.reference, store.book_index());
            let ranges = ranges.unwrap_or_default();
            let mut hymns = hymns_for(store, echoes, pairings, default_hymnal, &ranges)?;
            hymns.truncate(PROPOSED);
            Ok(hymns)
        })
        .collect()
}
