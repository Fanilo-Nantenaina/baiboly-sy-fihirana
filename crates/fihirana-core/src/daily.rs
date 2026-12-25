//! Verset proposé chaque jour, selon le temps de l’Église.

use crate::calendar::Date;
use crate::moments::{Moment, season};
use crate::quote::{self, Quote};
use crate::reference::{self, Range};
use crate::repository::{ContentRepository, RepositoryResult};
use serde::{Deserialize, Serialize};

pub const DOCUMENT: &str = "andininy";

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Pick {
    pub reference: String,
    /// Caractères du titre d’un psaume, imprimé dans son premier verset.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub title: Option<u32>,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Picks {
    /// Absent : les jours qui n’ont pas de choix à eux.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub season: Option<Moment>,
    pub verses: Vec<Pick>,
}

/// Chaque liste est parcourue en entier avant de reprendre.
pub fn pick(lists: &[Picks], date: Date) -> Option<&Pick> {
    let verses = |of: Option<Moment>| {
        let list = lists.iter().find(|list| list.season == of)?;
        (!list.verses.is_empty()).then_some(&list.verses)
    };
    let list = season(date)
        .and_then(|now| verses(Some(now)))
        .or_else(|| verses(None))?;
    list.get(date.days().rem_euclid(list.len() as i64) as usize)
}

pub fn verse(
    store: &dyn ContentRepository,
    lists: &[Picks],
    date: Date,
) -> RepositoryResult<Option<Quote>> {
    let Some(pick) = pick(lists, date) else {
        return Ok(None);
    };
    let ranges = reference::parse(&pick.reference, store.book_index()).unwrap_or_default();
    match ranges.as_slice() {
        [range] => quoted(store, range, pick.title.unwrap_or_default()),
        _ => Ok(None),
    }
}

fn quoted(
    store: &dyn ContentRepository,
    range: &Range,
    title: u32,
) -> RepositoryResult<Option<Quote>> {
    let Some(mut passage) = store.passage(range)? else {
        return Ok(None);
    };
    if let Some(first) = passage.verses.first_mut() {
        first.verse = first.verse.starting_at(title);
    }
    Ok(Some(quote::passage(&passage)))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn list(season: Option<Moment>, names: &[&str]) -> Picks {
        let verses = names.iter().map(|name| Pick {
            reference: (*name).into(),
            title: None,
        });
        Picks {
            season,
            verses: verses.collect(),
        }
    }

    #[test]
    fn follows_the_season_then_comes_back() {
        let lists = [
            list(None, &["a", "b", "c"]),
            list(Some(Moment::Christmas), &["noely"]),
            list(Some(Moment::Passion), &[]),
        ];
        let on = |month, day| {
            pick(&lists, Date::new(2027, month, day))
                .unwrap()
                .reference
                .clone()
        };
        assert_eq!(on(1, 4), "noely");
        assert!(["a", "b", "c"].contains(&on(3, 1).as_str()));
        let mut three = [on(8, 1), on(8, 2), on(8, 3)];
        three.sort();
        assert_eq!(three, ["a", "b", "c"]);
        assert_eq!(on(8, 1), on(8, 4));
    }
}
