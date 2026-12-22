use crate::lectionary::{Reading, Sunday};
use crate::query::hymn_request;
use crate::reference::{self, BookIndex, Range};
use crate::repository::{ContentRepository, RepositoryResult};
use crate::shelf::Entry;
use std::collections::BTreeMap;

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
pub struct Pairings(Vec<Pairing>);

fn hymns_of(reading: &Reading) -> Vec<u32> {
    let ranges = reading.hymn_ranges.iter().flat_map(|[a, b]| *a..=*b);
    reading.hymns.iter().copied().chain(ranges).collect()
}

impl Pairings {
    pub fn new(sundays: &[Sunday], index: &BookIndex) -> Self {
        let mut pairings = Vec::new();
        for sunday in sundays {
            let readings = sunday
                .readings
                .iter()
                .flat_map(|series| std::iter::once(&series.epistle).chain(&series.gospels));
            for reading in readings {
                for range in reference::parse(&reading.reference, index).unwrap_or_default() {
                    pairings.push(Pairing {
                        sunday: sunday.name.clone(),
                        range,
                        hymns: hymns_of(reading),
                    });
                }
            }
        }
        Self(pairings)
    }

    /// Les chants les plus souvent associés d’abord, puis dans l’ordre du périkopa.
    pub fn hymns_for(&self, ranges: &[Range]) -> Vec<u32> {
        let mut found: BTreeMap<u32, (usize, usize)> = BTreeMap::new();
        let matching = self
            .0
            .iter()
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
        for pairing in self.0.iter().filter(|p| p.hymns.contains(&hymn)) {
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

/// Pour un passage, ses chants ; pour un chant du recueil principal, ses passages.
pub fn entries(
    store: &dyn ContentRepository,
    pairings: &Pairings,
    default_hymnal: &str,
    input: &str,
) -> RepositoryResult<Vec<Entry>> {
    if let Some((hymnal, number)) = hymn_request(input, &store.hymnals()?, default_hymnal) {
        if hymnal != default_hymnal {
            return Ok(Vec::new());
        }
        return pairings
            .occasions_for(number)
            .into_iter()
            .filter_map(|occasion| {
                let passage = store.passage(occasion.range).transpose()?;
                Some(passage.map(|p| Entry {
                    detail: Some(occasion.sundays.join(" · ")),
                    ..p.entry()
                }))
            })
            .collect();
    }
    let ranges = reference::parse(input, store.book_index()).unwrap_or_default();
    pairings
        .hymns_for(&ranges)
        .into_iter()
        .filter_map(|number| store.hymn(default_hymnal, number).transpose())
        .map(|hymn| hymn.map(|h| h.entry()))
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::lectionary::Series;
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
            &[
                sunday("Advento", "Mat. 21.1-9", &[44, 38]),
                sunday("Sampankazo", "Mat. 21.1-9", &[38, 39]),
                sunday("Noely", "Mat. 2.1-12", &[50]),
            ],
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
}
