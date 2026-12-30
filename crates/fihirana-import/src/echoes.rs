use crate::bible::model::Book;
use crate::hymns::katolika::Copies;
use crate::hymns::model::{Hymn, Hymnal};
use crate::kinship::Corpus;
use fihirana_core::citations::{self, Place};
use fihirana_core::lectionary::{Reading, Sunday};
use fihirana_core::model::{self, PassageVerse};
use fihirana_core::reference::{self, BookIndex, Range};
use fihirana_core::text::fold;
use fihirana_parts::settled;
use std::collections::{BTreeMap, HashMap};

const CROWD: usize = 250;
/// Un verset seul doit être presque le même ; une suite de versets se confirme elle-même.
const ALONE: f32 = 0.55;
const IN_A_RUN: f32 = 0.35;
const CONFIRMING: f32 = 0.3;
/// Au-delà, la phrase est une formule (« Ary hoy Jehovah tamin’i Mosesy »).
const FORMULA: usize = 5;
const PRINTED: f32 = 1.0;
const LONGEST_CITATION: u32 = 12;
const STANZA_ECHO: f32 = 0.42;
const SHORTEST: usize = 6;
const KINDRED: usize = 8;
const TWIN: f32 = 0.3;

/// Livre, chapitre et verset.
pub type VerseKey = (&'static str, u32, u32);
pub type HymnKey = (&'static str, u32);

#[derive(Default)]
pub struct Echoes {
    pub verses: BTreeMap<(VerseKey, VerseKey), f32>,
    pub hymns: BTreeMap<(HymnKey, VerseKey), f32>,
    pub kindred: Vec<(HymnKey, usize, HymnKey)>,
}

pub fn names(books: &[Book]) -> Vec<model::Book> {
    books
        .iter()
        .map(|b| model::Book {
            id: b.id.into(),
            order: b.order as u32,
            testament: b.testament.into(),
            name: b.name.into(),
            title: b.title.clone(),
            abbrev: b.abbrev.into(),
            aliases: b.aliases.iter().map(|a| a.to_string()).collect(),
            chapters: b.chapters.len() as u32,
        })
        .collect()
}

struct Bible<'a> {
    keys: Vec<VerseKey>,
    texts: Vec<String>,
    ranks: HashMap<VerseKey, usize>,
    books: &'a [Book],
    index: BookIndex,
}

impl<'a> Bible<'a> {
    fn new(books: &'a [Book]) -> Self {
        let mut keys = Vec::new();
        let mut texts = Vec::new();
        for book in books {
            for chapter in &book.chapters {
                for verse in &chapter.verses {
                    keys.push((book.id, chapter.n, verse.n));
                    texts.push(verse.text.clone());
                }
            }
        }
        Self {
            ranks: keys.iter().enumerate().map(|(i, k)| (*k, i)).collect(),
            keys,
            texts,
            books,
            index: BookIndex::new(&names(books)),
        }
    }

    /// Versets d’un renvoi précis ; un chapitre entier ne désigne aucun verset.
    fn verses_in(&self, range: &Range) -> Vec<VerseKey> {
        let ((chapter, Some(from)), (last, Some(to))) = (range.from, range.to) else {
            return Vec::new();
        };
        let Some(book) = self.books.iter().find(|b| b.id == range.book) else {
            return Vec::new();
        };
        if chapter != last || to < from || to - from >= LONGEST_CITATION {
            return Vec::new();
        }
        (from..=to)
            .map(|n| (book.id, chapter, n))
            .filter(|key| self.ranks.contains_key(key))
            .collect()
    }

    fn cited(&self, reference: &str) -> Vec<VerseKey> {
        let ranges = reference::parse(reference, &self.index).unwrap_or_default();
        ranges.iter().flat_map(|r| self.verses_in(r)).collect()
    }
}

fn raise<K: Ord>(scores: &mut BTreeMap<K, f32>, key: K, score: f32) {
    let known = scores.entry(key).or_default();
    *known = known.max(settled(score));
}

fn near(a: VerseKey, b: VerseKey, distance: u32) -> bool {
    a.0 == b.0 && a.1 == b.1 && a.2 != b.2 && a.2.abs_diff(b.2) <= distance
}

fn parallels(bible: &Bible, corpus: &Corpus, echoes: &mut Echoes) {
    let found: Vec<Vec<(usize, f32)>> = (0..bible.keys.len())
        .map(|rank| {
            let (book, chapter, _) = bible.keys[rank];
            let elsewhere = |other: usize| {
                let key = bible.keys[other];
                (key.0, key.1) != (book, chapter)
            };
            let mut like = corpus.like(rank, elsewhere, FORMULA + 1);
            like.retain(|(_, score)| *score >= CONFIRMING);
            like
        })
        .collect();
    for (rank, like) in found.iter().enumerate() {
        let here = bible.keys[rank];
        let formula = like.iter().filter(|(_, score)| *score >= ALONE).count() >= FORMULA;
        let long = fold(&bible.texts[rank]).split(' ').count() >= SHORTEST;
        for (other, score) in like {
            let there = bible.keys[*other];
            let confirmed = || {
                (rank.saturating_sub(3)..=(rank + 3).min(found.len() - 1))
                    .filter(|neighbour| near(bible.keys[*neighbour], here, 3))
                    .flat_map(|neighbour| &found[neighbour])
                    .any(|(parallel, _)| near(bible.keys[*parallel], there, 4))
            };
            let alone = *score >= ALONE && !formula && long;
            if alone || (*score >= IN_A_RUN && confirmed()) {
                raise(&mut echoes.verses, (here, there), *score);
                raise(&mut echoes.verses, (there, here), *score);
            }
        }
    }
}

fn printed_citations(bible: &Bible, echoes: &mut Echoes) {
    for book in bible.books {
        let place = Place {
            book_name: book.name,
            index: &bible.index,
        };
        for chapter in &book.chapters {
            for verse in &chapter.verses {
                let here = (book.id, chapter.n, verse.n);
                let passage_verse = PassageVerse {
                    chapter: chapter.n,
                    verse: model::Verse {
                        n: verse.n,
                        text: verse.text.clone(),
                        heading: None,
                        notes: verse.notes.clone(),
                        breaks: Vec::new(),
                    },
                    links: Vec::new(),
                };
                for link in citations::links(&passage_verse, &place, |_| true) {
                    for there in bible.cited(&link.query) {
                        raise(&mut echoes.verses, (here, there), PRINTED);
                        raise(&mut echoes.verses, (there, here), PRINTED);
                    }
                }
            }
        }
    }
}

fn parenthesised(text: &str) -> impl Iterator<Item = &str> {
    text.split('(')
        .skip(1)
        .filter_map(|rest| Some(rest.split_once(')')?.0))
}

fn sung_verses(bible: &Bible, corpus: &Corpus, key: HymnKey, hymn: &Hymn, echoes: &mut Echoes) {
    let named = [&hymn.title, &hymn.subtitle, &hymn.note];
    for reference in named.into_iter().flatten().flat_map(|t| parenthesised(t)) {
        for verse in bible.cited(reference) {
            raise(&mut echoes.hymns, (key, verse), PRINTED);
        }
    }
    let texts = hymn.stanzas.iter().map(|s| &s.lines).chain(&hymn.refrain);
    for text in texts.map(|lines| lines.join(" ")) {
        for (rank, score) in corpus.like_text(&text, 2) {
            let long = fold(&bible.texts[rank]).split(' ').count() >= SHORTEST;
            if score >= STANZA_ECHO && long {
                raise(&mut echoes.hymns, (key, bible.keys[rank]), score);
            }
        }
    }
}

fn sung_together(sundays: &[Sunday]) -> HashMap<(u32, u32), u32> {
    let mut together = HashMap::new();
    let readings = sundays
        .iter()
        .flat_map(|s| &s.readings)
        .flat_map(|series| std::iter::once(&series.epistle).chain(&series.gospels));
    for Reading { hymns, .. } in readings {
        for a in hymns {
            for b in hymns.iter().filter(|b| *b != a) {
                *together.entry((*a, *b)).or_default() += 1;
            }
        }
    }
    together
}

fn kindred(hymns: &[(HymnKey, &Hymn)], main: &str, sundays: &[Sunday], echoes: &mut Echoes) {
    let texts: Vec<String> = hymns
        .iter()
        .map(|(_, h)| {
            let lines = h.stanzas.iter().flat_map(|s| &s.lines);
            lines
                .chain(h.refrain.iter().flatten())
                .cloned()
                .collect::<Vec<_>>()
                .join(" ")
        })
        .collect();
    let corpus = Corpus::new(&texts, CROWD);
    let together = sung_together(sundays);
    for (rank, (key, hymn)) in hymns.iter().enumerate() {
        let words: HashMap<usize, f32> = corpus
            .like(rank, |other| other != rank, hymns.len())
            .into_iter()
            .collect();
        let mut close: Vec<(f32, HymnKey)> = hymns
            .iter()
            .enumerate()
            .filter(|(other, _)| *other != rank)
            .filter_map(|(other, (there, candidate))| {
                let words = words.get(&other).copied().unwrap_or(0.0);
                let theme = hymn.section.is_some() && hymn.section == candidate.section;
                let services = match (key.0 == main, there.0 == main) {
                    (true, true) => together.get(&(key.1, there.1)).copied().unwrap_or(0),
                    _ => 0,
                };
                (words >= TWIN || (theme && words > 0.0) || services > 0).then(|| {
                    let bonus = if theme { 0.12 } else { 0.0 };
                    (words + bonus + 0.1 * services.min(3) as f32, *there)
                })
            })
            .collect();
        close.sort_by(|a, b| b.0.total_cmp(&a.0).then(a.1.cmp(&b.1)));
        for (position, (_, there)) in close.into_iter().take(KINDRED).enumerate() {
            echoes.kindred.push((*key, position, there));
        }
    }
}

/// Recueils d’une même Église : on ne rapproche leurs chants qu’entre eux.
pub struct Family<'a> {
    pub hymnals: &'a [Hymnal],
    pub sundays: &'a [Sunday],
    pub copies: &'a [Copies],
}

/// Chaque exemplaire d’un chant renvoie de préférence aux chants de son propre livre.
fn spread(copies: &[Copies], echoes: &mut Echoes) {
    let groups: HashMap<HymnKey, &Copies> = copies.iter().map(|c| (c[0], c)).collect();
    let mut hymns = Vec::new();
    for ((hymn, verse), score) in &echoes.hymns {
        for twin in groups.get(hymn).into_iter().flat_map(|c| &c[1..]) {
            hymns.push(((*twin, *verse), *score));
        }
    }
    echoes.hymns.extend(hymns);
    let mut kindred = Vec::new();
    for (hymn, rank, other) in &echoes.kindred {
        for twin in groups.get(hymn).into_iter().flat_map(|c| &c[1..]) {
            let same_book = groups
                .get(other)
                .and_then(|c| c.iter().filter(|key| key.0 == twin.0).min());
            kindred.push((*twin, *rank, *same_book.unwrap_or(other)));
        }
    }
    echoes.kindred.extend(kindred);
}

pub fn find(books: &[Book], families: &[Family]) -> Echoes {
    let bible = Bible::new(books);
    let corpus = Corpus::new(&bible.texts, CROWD);
    let mut echoes = Echoes::default();
    parallels(&bible, &corpus, &mut echoes);
    printed_citations(&bible, &mut echoes);
    for family in families {
        let hymns: Vec<(HymnKey, &Hymn)> = family
            .hymnals
            .iter()
            .flat_map(|h| h.hymns.iter().map(move |hymn| ((h.id, hymn.number), hymn)))
            .filter(|(_, hymn)| !hymn.twin)
            .collect();
        for (key, hymn) in &hymns {
            sung_verses(&bible, &corpus, *key, hymn, &mut echoes);
        }
        let main = family.hymnals.first().map_or("", |h| h.id);
        kindred(&hymns, main, family.sundays, &mut echoes);
        spread(family.copies, &mut echoes);
    }
    echoes
}
