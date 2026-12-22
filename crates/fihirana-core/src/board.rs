use crate::model::Hymnal;
use crate::query::hymn_request;
use crate::reference::{self, Range};
use crate::repository::{ContentRepository, RepositoryResult};
use crate::shelf::Entry;
use serde::Serialize;

/// Ce que le tableau de l’église annonce pour un culte, dans l’ordre.
#[derive(Serialize, Clone, Default, Debug, PartialEq)]
pub struct Board {
    pub entries: Vec<Entry>,
    pub missing: Vec<String>,
}

enum Item {
    Hymn(String, u32),
    Passages(Vec<Entry>),
}

struct Reader<'a> {
    store: &'a dyn ContentRepository,
    hymnals: &'a [Hymnal],
    default_hymnal: &'a str,
}

fn segments(input: &str) -> impl Iterator<Item = Vec<&str>> {
    input.split([';', '/', '\n']).map(|segment| {
        segment
            .split_inclusive([',', ' '])
            .map(str::trim)
            .filter(|word| !word.is_empty())
            .collect()
    })
}

impl Reader<'_> {
    fn passages(&self, ranges: &[Range]) -> RepositoryResult<Option<Vec<Entry>>> {
        ranges
            .iter()
            .map(|range| Ok(self.store.passage(range)?.map(|passage| passage.entry())))
            .collect()
    }

    fn item(&self, text: &str) -> RepositoryResult<Option<Item>> {
        let text = text.trim_matches([',', ' ']);
        if let Some((hymnal, number)) = hymn_request(text, self.hymnals, self.default_hymnal) {
            return Ok(Some(Item::Hymn(hymnal, number)));
        }
        match reference::parse(text, self.store.book_index()) {
            Some(ranges) => Ok(self.passages(&ranges)?.map(Item::Passages)),
            None => Ok(None),
        }
    }

    /// Le plus long groupe de mots reconnu l’emporte : « 1 Kor 13 » avant « 1 ».
    fn next(&self, words: &[&str]) -> RepositoryResult<Option<(Item, usize)>> {
        for taken in (1..=words.len()).rev() {
            if let Some(item) = self.item(&words[..taken].join(" "))? {
                return Ok(Some((item, taken)));
            }
        }
        Ok(None)
    }

    fn items(&self, input: &str) -> RepositoryResult<Option<Vec<Item>>> {
        let mut items = Vec::new();
        for words in segments(input) {
            let mut rest = words.as_slice();
            while !rest.is_empty() {
                let Some((item, taken)) = self.next(rest)? else {
                    return Ok(None);
                };
                items.push(item);
                rest = &rest[taken..];
            }
        }
        Ok(Some(items))
    }

    fn name<'b>(&'b self, hymnal: &'b str) -> &'b str {
        self.hymnals
            .iter()
            .find(|h| h.id == hymnal)
            .map_or(hymnal, |h| &h.name)
    }
}

pub fn read(
    store: &dyn ContentRepository,
    hymnals: &[Hymnal],
    default_hymnal: &str,
    input: &str,
) -> RepositoryResult<Option<Board>> {
    let reader = Reader {
        store,
        hymnals,
        default_hymnal,
    };
    let Some(items) = reader.items(input)? else {
        return Ok(None);
    };
    if items.len() < 2 {
        return Ok(None);
    }
    let mut board = Board::default();
    for item in items {
        match item {
            Item::Passages(entries) => board.entries.extend(entries),
            Item::Hymn(hymnal, number) => match store.hymn(&hymnal, number)? {
                Some(hymn) => board.entries.push(hymn.entry()),
                None => board
                    .missing
                    .push(format!("{} {number}", reader.name(&hymnal))),
            },
        }
    }
    Ok((!board.entries.is_empty()).then_some(board))
}

impl Board {
    pub fn entry(&self) -> Entry {
        let join = |separator: &str, part: fn(&Entry) -> &str| {
            let parts: Vec<&str> = self.entries.iter().map(part).collect();
            parts.join(separator)
        };
        Entry {
            query: join(" ; ", |e| &e.query),
            label: join(" · ", |e| {
                e.label.strip_prefix("Fihirana ").unwrap_or(&e.label)
            }),
            detail: None,
        }
    }
}
