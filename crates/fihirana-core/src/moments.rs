use crate::calendar::{self, Date};
use crate::echoes::HymnId;
use crate::repository::{ContentRepository, RepositoryResult};
use crate::shelf::Entry;
use serde::{Deserialize, Serialize};

const SUGGESTED: usize = 6;

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Moment {
    Advent,
    Christmas,
    YearEnd,
    NewYear,
    Passion,
    Easter,
    Ascension,
    Pentecost,
    Morning,
    Evening,
}

/// Chants que le recueil réserve à un moment du jour ou de l’année.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct MomentHymns {
    pub moment: Moment,
    pub title: String,
    pub hymns: Vec<HymnId>,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Suggestion {
    pub title: String,
    pub entries: Vec<Entry>,
}

pub fn season(date: Date) -> Option<Moment> {
    let easter = calendar::easter(date.year).days();
    let from_easter = date.days() - easter;
    match (date.month, date.day) {
        (12, 30..) => return Some(Moment::YearEnd),
        (12, 24..) | (1, 3..=6) => return Some(Moment::Christmas),
        (1, 1..=2) => return Some(Moment::NewYear),
        _ if date >= calendar::advent(date.year) => return Some(Moment::Advent),
        _ => {}
    }
    match from_easter {
        -46..=-1 => Some(Moment::Passion),
        0..=38 => Some(Moment::Easter),
        39..=48 => Some(Moment::Ascension),
        49..=55 => Some(Moment::Pentecost),
        _ => None,
    }
}

fn time_of_day(hour: u32) -> Option<Moment> {
    match hour {
        4..=9 => Some(Moment::Morning),
        17.. | 0..=2 => Some(Moment::Evening),
        _ => None,
    }
}

/// La sélection avance chaque jour, pour parcourir peu à peu tous les chants du moment.
fn turn(hymns: &[HymnId], date: Date) -> impl Iterator<Item = &HymnId> {
    let shown = hymns.len().min(SUGGESTED);
    let start = date.days().unsigned_abs() as usize * shown;
    (0..shown).map(move |step| &hymns[(start + step) % hymns.len()])
}

pub fn suggestions(
    store: &dyn ContentRepository,
    moments: &[MomentHymns],
    date: Date,
    hour: u32,
) -> RepositoryResult<Vec<Suggestion>> {
    [season(date), time_of_day(hour)]
        .into_iter()
        .flatten()
        .filter_map(|now| moments.iter().find(|m| m.moment == now))
        .map(|MomentHymns { title, hymns, .. }| {
            let entries = turn(hymns, date)
                .filter_map(|(hymnal, number)| store.hymn(hymnal, *number).transpose())
                .map(|hymn| hymn.map(|h| h.entry()))
                .collect::<RepositoryResult<_>>()?;
            Ok(Suggestion {
                title: title.clone(),
                entries,
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn follows_the_church_year() {
        let on = |year, month, day| season(Date::new(year, month, day));
        assert_eq!(on(2026, 12, 22), Some(Moment::Advent));
        assert_eq!(on(2026, 12, 25), Some(Moment::Christmas));
        assert_eq!(on(2026, 12, 31), Some(Moment::YearEnd));
        assert_eq!(on(2027, 1, 1), Some(Moment::NewYear));
        assert_eq!(on(2027, 3, 26), Some(Moment::Passion));
        assert_eq!(on(2027, 3, 28), Some(Moment::Easter));
        assert_eq!(on(2027, 5, 6), Some(Moment::Ascension));
        assert_eq!(on(2027, 5, 16), Some(Moment::Pentecost));
        assert_eq!(on(2027, 8, 1), None);
    }

    #[test]
    fn follows_the_hour() {
        assert_eq!(time_of_day(6), Some(Moment::Morning));
        assert_eq!(time_of_day(12), None);
        assert_eq!(time_of_day(20), Some(Moment::Evening));
        assert_eq!(time_of_day(1), Some(Moment::Evening));
    }

    #[test]
    fn every_hymn_gets_its_turn() {
        let hymns = |count| -> Vec<HymnId> { (0..count).map(|n| ("ffpm".into(), n)).collect() };
        let christmas = hymns(30);
        let mut sung: Vec<&HymnId> = (0..9)
            .flat_map(|day| turn(&christmas, Date::new(2026, 12, 20).plus(day)))
            .collect();
        sung.sort_unstable();
        sung.dedup();
        assert_eq!(sung.len(), 30);
        assert_eq!(turn(&hymns(2), Date::new(2026, 12, 20)).count(), 2);
    }
}
