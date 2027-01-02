use crate::board;
use crate::citations::{self, Place};
use crate::model::{
    Answer, HitGroup, Hymn, HymnSummary, Hymnal, Kind, Page, Passage, SearchResults,
};
use crate::prayers;
use crate::quote::join_labels;
use crate::reference::{self, Range};
use crate::repository::{ContentRepository, RepositoryResult};
use crate::shelf::Entry;
use crate::text::fold;
use serde::{Deserialize, Serialize};

/// Assez pour remplir plusieurs écrans ; la suite se demande en descendant.
const HITS_PER_PAGE: u32 = 100;

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Reply {
    pub answer: Answer,
    pub entry: Option<Entry>,
    pub previous: Option<Entry>,
    pub next: Option<Entry>,
}

impl Reply {
    fn alone(answer: Answer) -> Self {
        Self {
            answer,
            entry: None,
            previous: None,
            next: None,
        }
    }
}

fn hymnal_for<'a>(prefix: &str, hymnals: &'a [Hymnal]) -> Option<&'a Hymnal> {
    let p = fold(prefix);
    let named = |h: &&Hymnal| h.id == p || h.abbrev == p;
    let begins = |h: &&Hymnal| {
        fold(&h.name)
            .split(' ')
            .any(|w| w.starts_with(&p) && w != "fihirana")
    };
    hymnals
        .iter()
        .find(named)
        .or_else(|| hymnals.iter().find(begins))
}

pub(crate) fn hymn_request(
    input: &str,
    hymnals: &[Hymnal],
    default_hymnal: &str,
) -> Option<(String, u32)> {
    let mark = input.trim_start_matches(|c: char| !c.is_ascii_digit());
    let prefix = input[..input.len() - mark.len()].trim();
    let hymnal = if prefix.is_empty() {
        hymnals.iter().find(|h| h.id == default_hymnal)?
    } else {
        hymnal_for(prefix, hymnals)?
    };
    Some((hymnal.id.clone(), hymnal.number(mark.trim())?))
}

/// Premiers mots de ce que la saisie désigne.
pub(crate) fn opening(
    store: &dyn ContentRepository,
    hymnals: &[Hymnal],
    default_hymnal: &str,
    input: &str,
) -> RepositoryResult<Option<String>> {
    if let Some(prayer) = prayers::reply(store, input)? {
        return Ok(prayer.entry.and_then(|entry| entry.detail));
    }
    if let Some((hymnal, number)) = hymn_request(input, hymnals, default_hymnal)
        && let Some(hymn) = store.hymn(&hymnal, number)?
    {
        return Ok(hymn.entry().detail);
    }
    let ranges = reference::parse(input, store.book_index()).unwrap_or_default();
    let Some(range) = ranges.first() else {
        return Ok(None);
    };
    let passage = store.passage(&range.first_verse())?;
    Ok(passage.and_then(|passage| passage.entry().detail))
}

fn hymn_reply(store: &dyn ContentRepository, hymn: Hymn) -> RepositoryResult<Reply> {
    let summary = |HymnSummary {
                       mark, first_line, ..
                   }: HymnSummary| Entry {
        query: format!("{} {mark}", hymn.hymnal),
        label: format!("{} {mark}", hymn.hymnal_name),
        detail: Some(first_line),
    };
    let (previous, next) = store.hymn_neighbors(&hymn.hymnal, hymn.number)?;
    Ok(Reply {
        entry: Some(hymn.entry()),
        previous: previous.map(summary),
        next: next.map(summary),
        answer: Answer::Hymn(Box::new(hymn)),
    })
}

fn chapter_entry(store: &dyn ContentRepository, book: usize, chapter: u32) -> Entry {
    let label = format!("{} {chapter}", store.books()[book].name);
    Entry {
        query: label.clone(),
        label,
        detail: None,
    }
}

fn chapter_neighbors(
    store: &dyn ContentRepository,
    range: &Range,
) -> Option<(Option<Entry>, Option<Entry>)> {
    let chapter = range.whole_chapter()?;
    let books = store.books();
    let book = books.iter().position(|b| b.id == range.book)?;
    let previous = if chapter > 1 {
        Some((book, chapter - 1))
    } else {
        book.checked_sub(1).map(|b| (b, books[b].chapters))
    };
    let next = if chapter < books[book].chapters {
        Some((book, chapter + 1))
    } else {
        (book + 1 < books.len()).then_some((book + 1, 1))
    };
    let entry = |at: Option<(usize, u32)>| at.map(|(b, c)| chapter_entry(store, b, c));
    Some((entry(previous), entry(next)))
}

fn passages_reply(
    store: &dyn ContentRepository,
    ranges: &[Range],
    mut passages: Vec<Passage>,
) -> Option<Reply> {
    let first = passages.first()?;
    let labels: Vec<String> = passages.iter().map(|p| p.label.clone()).collect();
    let label = join_labels(&labels);
    let detail = first.verses.first().map(|v| v.verse.text.clone());
    let (previous, next) = match ranges {
        [range] => chapter_neighbors(store, range).unwrap_or_default(),
        _ => (None, None),
    };
    let known = |range: &Range| store.holds(range);
    for passage in &mut passages {
        let place = Place {
            book_name: &passage.book_name,
            index: store.book_index(),
        };
        for verse in &mut passage.verses {
            verse.links = citations::links(verse, &place, known);
        }
    }
    Some(Reply {
        entry: Some(Entry {
            query: label.clone(),
            label,
            detail,
        }),
        previous,
        next,
        answer: Answer::Passages(passages),
    })
}

/// Ce que la saisie peut désigner : tout, ou le seul contenu de l’onglet où elle est faite.
#[derive(Deserialize, Clone, Copy, Default, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Scope {
    #[default]
    All,
    Bible,
    Hymns,
}

fn search(store: &dyn ContentRepository, input: &str, scope: Scope) -> RepositoryResult<Reply> {
    let first = |kind: Kind, searched: &[Scope]| {
        if searched.contains(&scope) {
            more(store, input, kind, 0, 0)
        } else {
            Ok(HitGroup::default())
        }
    };
    Ok(Reply::alone(Answer::Search(SearchResults {
        hymns: first(Kind::Hymns, &[Scope::All, Scope::Hymns])?,
        prayers: first(Kind::Prayers, &[Scope::All])?,
        verses: first(Kind::Verses, &[Scope::All, Scope::Bible])?,
    })))
}

/// La suite d’une liste de résultats, par pages entières, au moins jusqu’à `to`.
pub fn more(
    store: &dyn ContentRepository,
    input: &str,
    kind: Kind,
    from: u32,
    to: u32,
) -> RepositoryResult<HitGroup> {
    let pages = to.saturating_sub(from).div_ceil(HITS_PER_PAGE).max(1);
    let limit = pages.saturating_mul(HITS_PER_PAGE);
    store.hits(input, kind, Page { from, limit })
}

pub fn reply(
    store: &dyn ContentRepository,
    default_hymnal: &str,
    input: &str,
    scope: Scope,
) -> RepositoryResult<Reply> {
    let input = input.trim();
    if input.is_empty() {
        return Ok(Reply::alone(Answer::Nothing));
    }
    if let Some(reply) = prayers::reply(store, input)? {
        return Ok(reply);
    }
    let hymnals = store.hymnals()?;
    if scope != Scope::Bible
        && let Some((hymnal, number)) = hymn_request(input, &hymnals, default_hymnal)
        && let Some(hymn) = store.hymn(&hymnal, number)?
    {
        return hymn_reply(store, hymn);
    }
    let ranges = match scope {
        Scope::Hymns => Vec::new(),
        _ => reference::parse(input, store.book_index()).unwrap_or_default(),
    };
    let mut passages = Vec::new();
    for range in &ranges {
        passages.extend(store.passage(range)?);
    }
    if passages.len() == ranges.len()
        && let Some(reply) = passages_reply(store, &ranges, std::mem::take(&mut passages))
    {
        return Ok(reply);
    }
    if scope != Scope::Bible
        && let Some(board) = board::read(store, &hymnals, default_hymnal, input)?
    {
        return Ok(Reply {
            entry: Some(board.entry()),
            ..Reply::alone(Answer::Board(board))
        });
    }
    if let Some(reply) = passages_reply(store, &ranges, passages) {
        return Ok(reply);
    }
    search(store, input, scope)
}

#[cfg(test)]
mod tests {
    use super::*;

    fn hymnals() -> Vec<Hymnal> {
        [
            ("ffpm", "Fihirana FFPM", "ffpm"),
            ("fanampiny", "Fihirana Fanampiny", "ff"),
            ("antema", "Antema", "ant"),
        ]
        .map(|(id, name, abbrev)| Hymnal {
            id: id.into(),
            name: name.into(),
            abbrev: abbrev.into(),
            paged: false,
        })
        .into()
    }

    #[test]
    fn hymn_requests() {
        let h = hymnals();
        assert_eq!(hymn_request("452", &h, "ffpm"), Some(("ffpm".into(), 452)));
        assert_eq!(
            hymn_request("fan 12", &h, "ffpm"),
            Some(("fanampiny".into(), 12))
        );
        assert_eq!(
            hymn_request("FF 17", &h, "ffpm"),
            Some(("fanampiny".into(), 17))
        );
        assert_eq!(
            hymn_request("ffpm 17", &h, "ffpm"),
            Some(("ffpm".into(), 17))
        );
        assert_eq!(hymn_request("a3", &h, "ffpm"), Some(("antema".into(), 3)));
        assert_eq!(hymn_request("Sal 23", &h, "ffpm"), None);
        assert_eq!(hymn_request("Jao 3:16", &h, "ffpm"), None);
    }

    #[test]
    fn hymns_found_by_their_page() {
        let mut hymnals = hymnals();
        hymnals.push(Hymnal {
            id: "vh".into(),
            name: "Vavaka sy Hira".into(),
            abbrev: "vh".into(),
            paged: true,
        });
        let ask = |input| hymn_request(input, &hymnals, "vh");
        assert_eq!(ask("123"), Some(("vh".into(), 12300)));
        assert_eq!(ask("VH 123b"), Some(("vh".into(), 12301)));
        assert_eq!(ask("ffpm 123b"), None);
        assert_eq!(hymnals[3].mark(12301), "123b");
    }
}
