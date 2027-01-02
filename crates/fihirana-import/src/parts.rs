//! Les mêmes textes que `pack`, en petits morceaux pour l’app web.

use crate::bible::model::{self, Book};
use crate::echoes::{Echoes, HymnKey, VerseKey, names};
use crate::hymns::katolika::Copies;
use crate::hymns::model::{Hymn, Hymnal, Stanza};
use fihirana_core::model::{Stanza as CoreStanza, Verse};
use fihirana_core::prayers::{self, PrayerGroup};
use fihirana_parts::cut::{self, Family, Whole};
use fihirana_parts::{HymnLinks, HymnRef, HymnText, VerseLinks, VerseRef, Words};
use sha2::{Digest, Sha256};
use std::collections::{HashMap, HashSet};
use std::fs;
use std::path::Path;

const HASH_LENGTH: usize = 5;

type Originals<'a> = HashMap<HymnKey, (HymnKey, &'a Hymn)>;
type Res<T> = Result<T, Box<dyn std::error::Error>>;

pub struct Contents<'a> {
    pub books: &'a [Book],
    /// Recueils que les mêmes Églises ouvrent ensemble, et leurs chants imprimés plusieurs fois.
    pub families: &'a [(&'a [Hymnal], &'a [Copies])],
    pub prayer_books: &'a [(String, Vec<PrayerGroup>)],
    pub documents: &'a [(String, String)],
    pub echoes: &'a Echoes,
}

fn verse(verse: &model::Verse) -> Verse {
    Verse {
        n: verse.n,
        text: verse.text.clone(),
        heading: verse.heading.clone(),
        notes: verse.notes.clone(),
        breaks: verse.breaks.clone(),
    }
}

fn stanza(stanza: &Stanza) -> CoreStanza {
    CoreStanza {
        n: stanza.n,
        heading: stanza.heading.clone(),
        lines: stanza.lines.clone(),
        refrain_after: stanza.refrain_after,
    }
}

fn verse_ref((book, chapter, n): VerseKey) -> VerseRef {
    (book.into(), chapter, n)
}

fn hymn_ref((hymnal, number): HymnKey) -> HymnRef {
    (hymnal.into(), number)
}

fn same_words(a: &Hymn, b: &Hymn) -> bool {
    a.stanzas == b.stanzas && a.refrain == b.refrain
}

fn hymn(hymn: &Hymn, original: Option<&(HymnKey, &Hymn)>) -> HymnText {
    let opening = hymn.stanzas.iter().flat_map(|stanza| &stanza.lines).next();
    let own = original.is_none_or(|(_, other)| !same_words(hymn, other));
    HymnText {
        number: hymn.number,
        section: hymn.section.clone(),
        title: hymn.title.clone(),
        subtitle: hymn.subtitle.clone(),
        note: hymn.note.clone(),
        author: hymn.author.clone(),
        first_line: (opening != Some(&hymn.first_line)).then(|| hymn.first_line.clone()),
        refrain_first: hymn.refrain_first,
        copy_of: original.map(|(key, _)| hymn_ref(*key)),
        also: hymn.also.clone(),
        words: own.then(|| Words {
            stanzas: hymn.stanzas.iter().map(stanza).collect(),
            refrain: hymn.refrain.clone(),
        }),
    }
}

/// Pour chaque autre exemplaire, le premier de son groupe.
fn originals<'a>(hymnals: &'a [Hymnal], copies: &[Copies]) -> Originals<'a> {
    let mut hymns: HashMap<HymnKey, &Hymn> = HashMap::new();
    for hymnal in hymnals {
        hymns.extend(hymnal.hymns.iter().map(|h| ((hymnal.id, h.number), h)));
    }
    let mut originals = Originals::new();
    for group in copies {
        for copy in group.iter().skip(1) {
            originals.insert(*copy, (group[0], hymns[&group[0]]));
        }
    }
    originals
}

/// Les autres exemplaires d’un chant suivent l’original : leurs liens se déduisent des siens.
fn family(hymnals: &[Hymnal], copies: &[Copies], echoes: &Echoes) -> Family {
    let originals = originals(hymnals, copies);
    let mut texts = Vec::new();
    let mut links = HymnLinks::default();
    let mut own = HashSet::new();
    for hymnal in hymnals {
        let mut hymns = Vec::new();
        for text in &hymnal.hymns {
            let key = (hymnal.id, text.number);
            let original = originals.get(&key);
            if original.is_none() {
                own.insert(key);
            }
            links.hymns.push(hymn_ref(key));
            hymns.push(hymn(text, original));
        }
        texts.push((hymnal.naming(), hymns));
    }
    for ((hymn, verse), score) in &echoes.hymns {
        if own.contains(hymn) {
            let verses = links.sung.entry(hymn_ref(*hymn)).or_default();
            verses.push((verse_ref(*verse), *score));
        }
    }
    for (hymn, _, other) in &echoes.kindred {
        if own.contains(hymn) {
            let near = links.kindred.entry(hymn_ref(*hymn)).or_default();
            near.push(hymn_ref(*other));
        }
    }
    (texts, links)
}

fn whole(contents: &Contents) -> Res<Whole> {
    let texts = contents.books.iter().map(|book| {
        let chapters = book.chapters.iter();
        chapters
            .map(|c| c.verses.iter().map(verse).collect())
            .collect()
    });
    let mut documents = contents.documents.to_vec();
    for (church, groups) in contents.prayer_books {
        documents.push((prayers::document(church), serde_json::to_string(groups)?));
    }
    let families = contents.families.iter();
    let echoes = contents.echoes.verses.iter();
    Ok(Whole {
        books: names(contents.books).into_iter().zip(texts).collect(),
        families: families
            .map(|(hymnals, copies)| family(hymnals, copies, contents.echoes))
            .collect(),
        documents,
        verse_links: VerseLinks(
            echoes
                .map(|((from, to), score)| (verse_ref(*from), verse_ref(*to), *score))
                .collect(),
        ),
    })
}

/// Un fichier par morceau, nommé d’après son contenu, et leur liste : nom, fichier, taille.
pub fn write(folder: &Path, contents: &Contents) -> Res<usize> {
    if folder.exists() {
        fs::remove_dir_all(folder)?;
    }
    fs::create_dir_all(folder)?;
    let mut list = serde_json::Map::new();
    let mut total = 0;
    for (name, bytes) in cut::parts(&whole(contents)?)? {
        let hash = Sha256::digest(&bytes);
        let hash = hash.iter().take(HASH_LENGTH);
        let hash: String = hash.map(|b| format!("{b:02x}")).collect();
        let file = format!("{name}.{hash}.bin");
        fs::write(folder.join(&file), &bytes)?;
        total += bytes.len();
        list.insert(
            name,
            serde_json::json!({ "file": file, "size": bytes.len() }),
        );
    }
    let list = serde_json::to_string_pretty(&list)?;
    fs::write(folder.join("parts.json"), list)?;
    Ok(total)
}
