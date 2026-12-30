use crate::calendar::{Celebration, Date};
use crate::echoes::{self, EchoRepository, HymnId};
use crate::lectionary::{Direction, Lectionary, Reading, SeriesSetting};
use crate::query::hymn_request;
use crate::reference::{self, BookIndex, Range};
use crate::repository::{ContentRepository, RepositoryResult};
use crate::shelf::Entry;
use serde::Serialize;
use std::collections::BTreeMap;

/// Trois années liturgiques : la rotation complète des séries.
const CELEBRATIONS_AHEAD: usize = 190;
const CELEBRATIONS_SHOWN: usize = 3;

struct Pairing {
    sunday: String,
    range: Range,
    hymns: Vec<u32>,
}

#[derive(Debug, PartialEq)]
pub struct Occasion<'a> {
    pub range: &'a Range,
    pub sundays: Vec<&'a str>,
}

/// Lien entre passages et chants, tel que le périkopa l’établit.
#[derive(Default)]
pub struct Pairings {
    own: Vec<Pairing>,
    /// Ceux d’une Église au même recueil, quand la sienne n’en publie pas.
    borrowed: Vec<Pairing>,
}

fn hymns_of(reading: &Reading) -> Vec<u32> {
    let ranges = reading.hymn_ranges.iter().flat_map(|[a, b]| *a..=*b);
    reading.hymns.iter().copied().chain(ranges).collect()
}

impl Pairings {
    pub fn new(lectionary: &dyn Lectionary, index: &BookIndex) -> Self {
        let mut pairings = Vec::new();
        for (sunday, reading) in lectionary.paired_with_hymns() {
            for range in reference::parse(&reading.reference, index).unwrap_or_default() {
                pairings.push(Pairing {
                    sunday: sunday.into(),
                    range,
                    hymns: hymns_of(reading),
                });
            }
        }
        Self {
            own: pairings,
            borrowed: Vec::new(),
        }
    }

    pub fn is_empty(&self) -> bool {
        self.own.is_empty()
    }

    pub fn borrowing(self, other: Self) -> Self {
        Self {
            borrowed: other.own,
            ..self
        }
    }

    /// Les chants les plus souvent associés d’abord, puis dans l’ordre du périkopa.
    pub fn hymns_for(&self, ranges: &[Range]) -> Vec<u32> {
        let mut found: BTreeMap<u32, (usize, usize)> = BTreeMap::new();
        let matching = self
            .own
            .iter()
            .chain(&self.borrowed)
            .filter(|p| ranges.iter().any(|range| range.overlaps(&p.range)));
        for (rank, hymn) in matching.flat_map(|p| &p.hymns).enumerate() {
            found.entry(*hymn).or_insert((0, rank)).0 += 1;
        }
        let mut hymns: Vec<_> = found.into_iter().collect();
        hymns.sort_by_key(|(_, (count, rank))| (std::cmp::Reverse(*count), *rank));
        hymns.into_iter().map(|(hymn, _)| hymn).collect()
    }

    pub fn occasions_for(&self, hymn: u32) -> Vec<Occasion<'_>> {
        let mut occasions: Vec<Occasion> = Vec::new();
        for pairing in self.own.iter().filter(|p| p.hymns.contains(&hymn)) {
            match occasions.iter_mut().find(|o| *o.range == pairing.range) {
                Some(known) if known.sundays.contains(&pairing.sunday.as_str()) => {}
                Some(known) => known.sundays.push(&pairing.sunday),
                None => occasions.push(Occasion {
                    range: &pairing.range,
                    sundays: vec![&pairing.sunday],
                }),
            }
        }
        occasions
    }
}

#[derive(Serialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Kinship {
    /// Chants d’un passage : ceux qui le citent, puis ceux du périkopa.
    Hymns,
    /// Passages au texte voisin, ou auxquels le livre renvoie.
    Parallels,
    /// Lectures du périkopa associées à un chant.
    Readings,
    /// Versets repris dans les paroles d’un chant.
    Sung,
    /// Chants au thème ou aux paroles proches.
    Kindred,
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Related {
    pub kind: Kinship,
    pub entries: Vec<Entry>,
}

fn passage_entries(
    store: &dyn ContentRepository,
    ranges: Vec<Range>,
) -> RepositoryResult<Vec<Entry>> {
    ranges
        .iter()
        .filter_map(|range| store.passage(range).transpose())
        .map(|passage| passage.map(|p| p.entry()))
        .collect()
}

fn hymn_entries(
    store: &dyn ContentRepository,
    hymns: impl IntoIterator<Item = HymnId>,
    limit: usize,
) -> RepositoryResult<Vec<Entry>> {
    let mut entries: Vec<Entry> = Vec::new();
    for (hymnal, number) in hymns {
        if entries.len() == limit {
            break;
        }
        if let Some(hymn) = store.hymn(&hymnal, number)? {
            let entry = hymn.entry();
            if !entries.contains(&entry) {
                entries.push(entry);
            }
        }
    }
    Ok(entries)
}

fn around_hymn(
    store: &dyn ContentRepository,
    echoes: &dyn EchoRepository,
    pairings: &Pairings,
    default_hymnal: &str,
    (hymnal, number): HymnId,
) -> RepositoryResult<Vec<Related>> {
    let sung = echoes::passages(&echoes.verses_sung(&hymnal, number)?, &[]);
    let occasions = if hymnal == default_hymnal {
        pairings.occasions_for(number)
    } else {
        Vec::new()
    };
    let readings = occasions
        .into_iter()
        .filter_map(|occasion| {
            let passage = store.passage(occasion.range).transpose()?;
            Some(passage.map(|p| Entry {
                detail: Some(occasion.sundays.join(" · ")),
                ..p.entry()
            }))
        })
        .collect::<RepositoryResult<_>>()?;
    Ok(vec![
        Related {
            kind: Kinship::Sung,
            entries: passage_entries(store, sung)?,
        },
        Related {
            kind: Kinship::Readings,
            entries: readings,
        },
        Related {
            kind: Kinship::Kindred,
            entries: hymn_entries(store, echoes.kindred_hymns(&hymnal, number)?, usize::MAX)?,
        },
    ])
}

/// Chants qui reprennent ces passages, puis ceux que le périkopa leur associe.
pub(crate) fn hymns_for(
    store: &dyn ContentRepository,
    echoes: &dyn EchoRepository,
    pairings: &Pairings,
    default_hymnal: &str,
    ranges: &[Range],
    limit: usize,
) -> RepositoryResult<Vec<Entry>> {
    let mut singing = Vec::new();
    for range in ranges {
        singing.extend(echoes.hymns_singing(range)?);
    }
    let paired = pairings.hymns_for(ranges).into_iter();
    singing.extend(paired.map(|number| (default_hymnal.to_owned(), number)));
    hymn_entries(store, singing, limit)
}

fn around_passages(
    store: &dyn ContentRepository,
    echoes: &dyn EchoRepository,
    pairings: &Pairings,
    default_hymnal: &str,
    ranges: &[Range],
) -> RepositoryResult<Vec<Related>> {
    let mut alike = Vec::new();
    for range in ranges {
        alike.extend(echoes.echoes_of(range)?);
    }
    Ok(vec![
        Related {
            kind: Kinship::Parallels,
            entries: passage_entries(store, echoes::passages(&alike, ranges))?,
        },
        Related {
            kind: Kinship::Hymns,
            entries: hymns_for(store, echoes, pairings, default_hymnal, ranges, usize::MAX)?,
        },
    ])
}

/// Tout ce que l’on peut ouvrir à partir du chant ou des passages lus.
pub fn around(
    store: &dyn ContentRepository,
    echoes: &dyn EchoRepository,
    pairings: &Pairings,
    default_hymnal: &str,
    input: &str,
) -> RepositoryResult<Vec<Related>> {
    let mut found = match hymn_request(input, &store.hymnals()?, default_hymnal) {
        Some(hymn) => around_hymn(store, echoes, pairings, default_hymnal, hymn)?,
        None => {
            let ranges = reference::parse(input, store.book_index()).unwrap_or_default();
            around_passages(store, echoes, pairings, default_hymnal, &ranges)?
        }
    };
    found.retain(|related| !related.entries.is_empty());
    Ok(found)
}

/// Célébrations où l’on lit l’un de ces passages, les prochaines d’abord.
pub fn celebrations(
    lectionary: &dyn Lectionary,
    index: &BookIndex,
    ranges: &[Range],
    from: Date,
    setting: Option<SeriesSetting>,
) -> Vec<Celebration> {
    let mut found: Vec<Celebration> = Vec::new();
    let mut walk = |direction: Direction, step: i64| {
        let mut from = from;
        for _ in 0..CELEBRATIONS_AHEAD {
            if found.len() == CELEBRATIONS_SHOWN {
                break;
            }
            let day = lectionary.nearest(from, direction, setting.unwrap_or(SeriesSetting::ANY));
            from = day.celebration.date.plus(step);
            let read = day
                .known(setting.is_some())
                .filter_map(|r| reference::parse(&r.reading.reference, index))
                .flatten()
                .any(|reading| ranges.iter().any(|range| range.overlaps(&reading)));
            if read && !found.iter().any(|c| c.name == day.celebration.name) {
                found.push(day.celebration);
            }
        }
    };
    walk(Direction::Forward, 1);
    // Un périkopa publié au fil des mois s’arrête vite : les jours passés complètent.
    if lectionary.until().is_some() {
        walk(Direction::Backward, -1);
    }
    found
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::lectionary::{
        DatedDay, DatedLectionary, NamedReading, Reading, Series, SeriesLectionary, Sunday,
    };
    use crate::model::Book;

    fn index() -> BookIndex {
        BookIndex::new(&[Book {
            id: "MAT".into(),
            order: 0,
            testament: "NT".into(),
            name: "Matio".into(),
            title: "Matio".into(),
            abbrev: "Mat".into(),
            aliases: vec![],
            chapters: 28,
        }])
    }

    fn sunday(name: &str, reference: &str, hymns: &[u32]) -> Sunday {
        Sunday {
            name: name.into(),
            readings: vec![Series {
                series: vec![1],
                epistle: Reading {
                    reference: reference.into(),
                    hymns: hymns.into(),
                    ..Default::default()
                },
                gospels: vec![],
            }],
            ..Default::default()
        }
    }

    #[test]
    fn pairs_hymns_and_passages_both_ways() {
        let index = index();
        let pairings = Pairings::new(
            &SeriesLectionary::new(vec![
                sunday("Advento", "Mat. 21.1-9", &[44, 38]),
                sunday("Sampankazo", "Mat. 21.1-9", &[38, 39]),
                sunday("Noely", "Mat. 2.1-12", &[50]),
            ]),
            &index,
        );
        let ask = |input: &str| pairings.hymns_for(&reference::parse(input, &index).unwrap());
        assert_eq!(ask("Mat 21"), [38, 44, 39]);
        assert_eq!(ask("Mat 21:9-12"), [38, 44, 39]);
        assert!(ask("Mat 21:10-12").is_empty());
        let occasions = pairings.occasions_for(38);
        assert_eq!(occasions.len(), 1);
        assert_eq!(occasions[0].sundays, ["Advento", "Sampankazo"]);
    }

    #[test]
    fn a_church_without_series_still_names_its_days() {
        let day = |month, day, name: &str| DatedDay {
            date: Date::new(2026, month, day),
            name: name.into(),
            cause: None,
            theme: None,
            readings: vec![NamedReading {
                reading: Reading {
                    reference: "Mat. 5.1-12".into(),
                    ..Default::default()
                },
                ..Default::default()
            }],
        };
        let lectionary = DatedLectionary::new(vec![day(6, 7, "Taloha"), day(12, 27, "Ho avy")]);
        let index = index();
        let ranges = reference::parse("Mat 5:3", &index).unwrap();
        let from = Date::new(2026, 12, 25);
        let names: Vec<_> = celebrations(&lectionary, &index, &ranges, from, None)
            .into_iter()
            .map(|c| c.name)
            .collect();
        assert_eq!(names, ["Ho avy", "Taloha"]);
    }
}
