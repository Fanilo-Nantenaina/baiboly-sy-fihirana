//! Chants proposés à chaque place chantée du culte : ceux du jour, du temps de l’année, d’un thème du recueil.

use crate::echoes::HymnId;
use crate::lectionary::DayReadings;
use crate::moments;
use crate::profile::Profile;
use crate::repository::{ContentRepository, RepositoryResult};
use crate::shelf::Entry;
use serde::{Deserialize, Serialize};
use std::collections::HashMap;

/// Chants des lectures du jour.
pub const WORD: &str = "word";
/// Chants du temps de l’année : Noël, Pâques…
pub const SEASON: &str = "season";

const OF_THE_WORD: &str = "Mifanaraka amin’ny Teny";

/// Chants que le recueil range sous un même thème.
#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct HymnTheme {
    pub id: String,
    pub title: String,
    pub hymns: Vec<HymnId>,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct ThemeEntries {
    pub id: String,
    pub title: String,
    pub entries: Vec<Entry>,
}

/// Les chants des recueils d’une Église, nommés par leur premier vers.
struct Names(HashMap<HymnId, Entry>);

impl Names {
    fn read(store: &dyn ContentRepository, hymnals: &[String]) -> RepositoryResult<Self> {
        let mut names = HashMap::new();
        for hymnal in store.hymnals()?.iter().filter(|h| hymnals.contains(&h.id)) {
            for hymn in store.hymn_index(&hymnal.id)? {
                let entry = Entry {
                    query: format!("{} {}", hymnal.id, hymn.mark),
                    label: format!("{} {}", hymnal.name, hymn.mark),
                    detail: Some(hymn.first_line),
                };
                names.insert((hymnal.id.clone(), hymn.number), entry);
            }
        }
        Ok(Self(names))
    }

    fn theme<'a>(
        &self,
        id: &str,
        title: &str,
        hymns: impl IntoIterator<Item = &'a HymnId>,
    ) -> ThemeEntries {
        let entries = hymns.into_iter().filter_map(|hymn| self.0.get(hymn));
        ThemeEntries {
            id: id.into(),
            title: title.into(),
            entries: entries.cloned().collect(),
        }
    }
}

/// Les chants que l’Église publie pour ce jour, sinon ceux que l’app rapproche de ses lectures.
fn of_the_word(
    names: &Names,
    main_hymnal: &str,
    day: &DayReadings,
    series_known: bool,
    proposed: &[Vec<Entry>],
) -> ThemeEntries {
    let published: Vec<HymnId> = day
        .known(series_known)
        .flat_map(|named| {
            let ranges = named.reading.hymn_ranges.iter();
            let listed = named.reading.hymns.iter().copied();
            listed.chain(ranges.flat_map(|[first, last]| *first..=*last))
        })
        .map(|number| (main_hymnal.to_owned(), number))
        .collect();
    let mut theme = names.theme(WORD, OF_THE_WORD, &published);
    for entry in proposed.iter().flatten() {
        theme.entries.push(entry.clone());
    }
    let mut seen = Vec::new();
    theme.entries.retain(|entry| {
        let new = !seen.contains(&entry.query);
        seen.push(entry.query.clone());
        new
    });
    theme
}

pub fn proposed(
    store: &dyn ContentRepository,
    profile: &Profile,
    day: &DayReadings,
    series_known: bool,
    of_day: &[Vec<Entry>],
) -> RepositoryResult<Vec<ThemeEntries>> {
    let names = Names::read(store, &profile.hymnals)?;
    let season = moments::season(day.celebration.date)
        .and_then(|season| profile.moments.iter().find(|m| m.moment == season))
        .map(|season| names.theme(SEASON, &season.title, &season.hymns));
    let themes = profile.themes.iter();
    let themes = themes.map(|theme| names.theme(&theme.id, &theme.title, &theme.hymns));
    let word = of_the_word(&names, profile.main_hymnal(), day, series_known, of_day);
    Ok([word].into_iter().chain(season).chain(themes).collect())
}
