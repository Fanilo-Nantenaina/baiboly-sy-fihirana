//! Rapprochements : versets et chants y sont des rangs, écrits par écarts.

use crate::numbers::{put, take};
use fihirana_core::model::Book;
use std::collections::BTreeMap;

pub type VerseRef = (String, u32, u32);
pub type HymnRef = (String, u32);

/// Une puissance de deux : les scores s’additionnent sans arrondi, donc se classent partout pareil.
const FULL_SCORE: f32 = 128.0;

/// Le score tel qu’il se relira, à la même précision dans tous les paquets.
pub fn settled(score: f32) -> f32 {
    (score * FULL_SCORE).round() / FULL_SCORE
}

/// Versets qui se répondent, chaque paire donnée une seule fois.
#[derive(Clone, Default, Debug, PartialEq)]
pub struct VerseLinks(pub Vec<(VerseRef, VerseRef, f32)>);

/// Versets repris par les chants de recueils réunis, et chants proches, les plus proches d’abord.
#[derive(Clone, Default, Debug, PartialEq)]
pub struct HymnLinks {
    pub hymns: Vec<HymnRef>,
    pub sung: BTreeMap<HymnRef, Vec<(VerseRef, f32)>>,
    pub kindred: BTreeMap<HymnRef, Vec<HymnRef>>,
}

/// Rang de chaque verset dans la Baiboly, et retour.
pub struct VerseRanks<'a> {
    books: &'a [Book],
    sizes: &'a [Vec<u32>],
}

impl<'a> VerseRanks<'a> {
    pub fn new(books: &'a [Book], sizes: &'a [Vec<u32>]) -> Self {
        Self { books, sizes }
    }

    fn rank(&self, (id, chapter, verse): &VerseRef) -> Option<u32> {
        let book = self.books.iter().position(|b| b.id == *id)?;
        let before: u32 = self.sizes[..book].iter().flatten().sum();
        let chapters = &self.sizes[book][..*chapter as usize - 1];
        Some(before + chapters.iter().sum::<u32>() + verse - 1)
    }

    fn verse(&self, mut rank: u32) -> Option<VerseRef> {
        for (book, chapters) in self.books.iter().zip(self.sizes) {
            for (count, chapter) in chapters.iter().zip(1..) {
                if rank < *count {
                    return Some((book.id.clone(), chapter, rank + 1));
                }
                rank -= count;
            }
        }
        None
    }
}

fn score(value: f32) -> u32 {
    (value * FULL_SCORE).round() as u32
}

pub fn write_verses(links: &VerseLinks, ranks: &VerseRanks) -> Vec<u8> {
    let mut pairs: Vec<(u32, u32, u32)> = links
        .0
        .iter()
        .filter_map(|(a, b, s)| Some((ranks.rank(a)?, ranks.rank(b)?, score(*s))))
        .map(|(a, b, s)| (a.min(b), a.max(b), s))
        .collect();
    pairs.sort_unstable();
    pairs.dedup_by_key(|(a, b, _)| (*a, *b));
    let mut out = Vec::new();
    let mut last = 0;
    for (a, b, s) in pairs {
        put(&mut out, a - last);
        put(&mut out, b - a);
        put(&mut out, s);
        last = a;
    }
    out
}

pub fn read_verses(mut bytes: &[u8], ranks: &VerseRanks) -> Option<VerseLinks> {
    let mut links = Vec::new();
    let mut a = 0;
    while !bytes.is_empty() {
        a += take(&mut bytes)?;
        let b = a + take(&mut bytes)?;
        let score = take(&mut bytes)? as f32 / FULL_SCORE;
        links.push((ranks.verse(a)?, ranks.verse(b)?, score));
    }
    Some(VerseLinks(links))
}

type HymnsByBook = Vec<(String, Vec<u32>)>;

fn by_hymnal(hymns: &[HymnRef]) -> HymnsByBook {
    let groups = hymns.chunk_by(|a, b| a.0 == b.0);
    let numbers = |group: &[HymnRef]| group.iter().map(|(_, number)| *number).collect();
    groups.map(|g| (g[0].0.clone(), numbers(g))).collect()
}

/// D’abord l’appel des chants, puis pour chacun ses versets et ses voisins, désignés par leur rang.
pub fn write_hymns(links: &HymnLinks, ranks: &VerseRanks) -> Vec<u8> {
    let mut out = Vec::new();
    let hymnals = by_hymnal(&links.hymns);
    put(&mut out, hymnals.len() as u32);
    for (hymnal, numbers) in &hymnals {
        put(&mut out, hymnal.len() as u32);
        out.extend(hymnal.as_bytes());
        put(&mut out, numbers.len() as u32);
        let mut last = 0;
        for number in numbers {
            put(&mut out, number - last);
            last = *number;
        }
    }
    let known: BTreeMap<&HymnRef, u32> = links.hymns.iter().zip(0..).collect();
    for hymn in &links.hymns {
        let sung = links.sung.get(hymn).into_iter().flatten();
        let sung: Vec<_> = sung
            .filter_map(|(verse, s)| Some((ranks.rank(verse)?, score(*s))))
            .collect();
        put(&mut out, sung.len() as u32);
        for (verse, score) in sung {
            put(&mut out, verse);
            put(&mut out, score);
        }
        let kindred = links.kindred.get(hymn).into_iter().flatten();
        let kindred: Vec<u32> = kindred.filter_map(|k| known.get(k).copied()).collect();
        put(&mut out, kindred.len() as u32);
        for rank in kindred {
            put(&mut out, rank);
        }
    }
    out
}

fn read_roll(bytes: &mut &[u8]) -> Option<Vec<HymnRef>> {
    let mut hymns = Vec::new();
    for _ in 0..take(bytes)? {
        let length = take(bytes)? as usize;
        let (name, rest) = bytes.split_at_checked(length)?;
        *bytes = rest;
        let name = str::from_utf8(name).ok()?;
        let mut number = 0;
        for _ in 0..take(bytes)? {
            number += take(bytes)?;
            hymns.push((name.to_owned(), number));
        }
    }
    Some(hymns)
}

pub fn read_hymns(mut bytes: &[u8], ranks: &VerseRanks) -> Option<HymnLinks> {
    let hymns = read_roll(&mut bytes)?;
    let mut sung = BTreeMap::new();
    let mut kindred = BTreeMap::new();
    for hymn in &hymns {
        let verses: Option<Vec<(VerseRef, f32)>> = (0..take(&mut bytes)?)
            .map(|_| {
                let verse = ranks.verse(take(&mut bytes)?)?;
                Some((verse, take(&mut bytes)? as f32 / FULL_SCORE))
            })
            .collect();
        let near: Option<Vec<HymnRef>> = (0..take(&mut bytes)?)
            .map(|_| hymns.get(take(&mut bytes)? as usize).cloned())
            .collect();
        sung.insert(hymn.clone(), verses?);
        kindred.insert(hymn.clone(), near?);
    }
    sung.retain(|_, verses| !verses.is_empty());
    kindred.retain(|_, near| !near.is_empty());
    Some(HymnLinks {
        hymns,
        sung,
        kindred,
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    fn books() -> (Vec<Book>, Vec<Vec<u32>>) {
        let book = |id: &str| Book {
            id: id.into(),
            order: 0,
            testament: "NT".into(),
            name: id.into(),
            title: id.into(),
            abbrev: id.into(),
            aliases: vec![],
            chapters: 2,
        };
        (vec![book("JHN"), book("ACT")], vec![vec![3, 200], vec![5]])
    }

    #[test]
    fn links_come_back_from_their_ranks() {
        let (books, sizes) = books();
        let ranks = VerseRanks::new(&books, &sizes);
        let verse = |id: &str, chapter, n| (id.to_owned(), chapter, n);
        let pair = (verse("JHN", 2, 200), verse("ACT", 1, 4), 0.625);
        let both = VerseLinks(vec![
            (pair.1.clone(), pair.0.clone(), pair.2),
            (pair.0.clone(), pair.1.clone(), pair.2),
        ]);
        let written = write_verses(&both, &ranks);
        assert_eq!(read_verses(&written, &ranks), Some(VerseLinks(vec![pair])));

        let hymn = |id: &str, number| (id.to_owned(), number);
        let links = HymnLinks {
            hymns: vec![hymn("ffpm", 1), hymn("ffpm", 300), hymn("ant", 7)],
            sung: [(hymn("ffpm", 300), vec![(verse("JHN", 1, 3), 0.5)])].into(),
            kindred: [(hymn("ant", 7), vec![hymn("ffpm", 300), hymn("ffpm", 1)])].into(),
        };
        let written = write_hymns(&links, &ranks);
        assert_eq!(read_hymns(&written, &ranks), Some(links));
        assert_eq!(read_hymns(&written[..9], &ranks), None);
    }
}
