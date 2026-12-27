//! Découpe le contenu en morceaux assez petits pour une connexion médiocre.

use crate::bible::{self, Chapters};
use crate::catalog::{BASE, Catalog, DOCUMENT, Holding};
use crate::hymns::{self, HymnText};
use crate::links::{self, HymnLinks, VerseLinks, VerseRanks};
use crate::{documents, squeeze};
use fihirana_core::model::{Book, Hymnal};
use fihirana_core::repository::{RepositoryError, RepositoryResult};
use std::collections::BTreeMap;

const BIBLE_PART: usize = 160_000;
const HYMNS_PART: usize = 260_000;

pub type Family = (Vec<(Hymnal, Vec<HymnText>)>, HymnLinks);

pub struct Whole {
    pub books: Vec<(Book, Chapters)>,
    /// Recueils que les mêmes Églises ouvrent ensemble.
    pub families: Vec<Family>,
    pub documents: Vec<(String, String)>,
    pub verse_links: VerseLinks,
}

struct Part {
    name: String,
    holdings: Vec<Holding>,
    bytes: Vec<u8>,
}

/// Réunit des éléments qui se suivent tant que leur taille reste sous la limite.
fn grouped<T>(
    items: impl IntoIterator<Item = T>,
    size: impl Fn(&T) -> usize,
    limit: usize,
) -> Vec<Vec<T>> {
    let mut groups: Vec<Vec<T>> = Vec::new();
    let mut filled = 0;
    for item in items {
        let weight = size(&item);
        match groups.last_mut() {
            Some(group) if filled + weight <= limit => group.push(item),
            _ => {
                groups.push(vec![item]);
                filled = 0;
            }
        }
        filled += weight;
    }
    groups
}

fn bible_parts(books: &[(Book, Chapters)]) -> Vec<Part> {
    let write = |(book, chapters): &&(Book, Chapters)| bible::write(&[(&book.id, chapters)]);
    let groups = grouped(books, |book| write(book).len(), BIBLE_PART);
    let part = |(books, rank): (Vec<&(Book, Chapters)>, u32)| {
        let named: Vec<_> = books.iter().map(|(b, c)| (b.id.as_str(), c)).collect();
        Part {
            name: format!("baiboly-{rank:02}"),
            holdings: books
                .iter()
                .map(|(b, _)| Holding::Book(b.id.clone()))
                .collect(),
            bytes: bible::write(&named).into_bytes(),
        }
    };
    groups.into_iter().zip(1..).map(part).collect()
}

fn hymn_part(name: String, hymns: &[(&str, &HymnText)]) -> Part {
    let slices = hymns.chunk_by(|a, b| a.0 == b.0);
    let slices: Vec<(&str, Vec<HymnText>)> = slices
        .map(|slice| {
            (
                slice[0].0,
                slice.iter().map(|(_, h)| (*h).clone()).collect(),
            )
        })
        .collect();
    let written: Vec<_> = slices.iter().map(|(id, h)| (*id, h.as_slice())).collect();
    let holding = |(id, hymns): &(&str, Vec<HymnText>)| {
        let (first, last) = (hymns.first()?, hymns.last()?);
        Some(Holding::Hymns((*id).to_owned(), first.number, last.number))
    };
    Part {
        name,
        holdings: slices.iter().filter_map(holding).collect(),
        bytes: hymns::write(&written).into_bytes(),
    }
}

fn family_parts((hymnals, links): &Family, ranks: &VerseRanks) -> Vec<Part> {
    let Some((first, _)) = hymnals.first() else {
        return Vec::new();
    };
    let all = hymnals
        .iter()
        .flat_map(|(hymnal, hymns)| hymns.iter().map(|hymn| (hymnal.id.as_str(), hymn)));
    let size = |(id, hymn): &(&str, &HymnText)| hymns::write(&[(id, &[(*hymn).clone()])]).len();
    let groups = grouped(all, size, HYMNS_PART).into_iter().zip(1..);
    let mut parts: Vec<Part> = groups
        .map(|(hymns, rank): (_, u32)| hymn_part(format!("hira-{}-{rank}", first.id), &hymns))
        .collect();
    parts.push(Part {
        name: format!("rohy-{}", first.id),
        holdings: hymnals
            .iter()
            .map(|(hymnal, _)| Holding::HymnLinks(hymnal.id.clone()))
            .collect(),
        bytes: links::write_hymns(links, ranks),
    });
    parts
}

type Named<'a> = Vec<(&'a str, &'a str)>;

/// « perikopa/flm » va avec les autres textes de cette Église ; le reste sert à toutes.
fn by_church(documents: &[(String, String)]) -> (Named<'_>, BTreeMap<&str, Named<'_>>) {
    let mut shared = Vec::new();
    let mut churches: BTreeMap<&str, Named> = BTreeMap::new();
    for (id, json) in documents {
        match id.split_once('/') {
            Some((_, church)) => churches.entry(church).or_default().push((id, json)),
            None => shared.push((id.as_str(), json.as_str())),
        }
    }
    (shared, churches)
}

/// Nom et contenu compressé de chaque morceau, le catalogue en premier.
pub fn parts(whole: &Whole) -> RepositoryResult<Vec<(String, Vec<u8>)>> {
    let books: Vec<Book> = whole.books.iter().map(|(book, _)| book.clone()).collect();
    let sizes: Vec<Vec<u32>> = whole
        .books
        .iter()
        .map(|(_, chapters)| chapters.iter().map(|c| c.len() as u32).collect())
        .collect();
    let ranks = VerseRanks::new(&books, &sizes);
    let (shared, churches) = by_church(&whole.documents);
    let mut parts: Vec<Part> = churches
        .into_iter()
        .map(|(church, documents)| Part {
            name: format!("fiangonana-{church}"),
            holdings: documents
                .iter()
                .map(|(id, _)| Holding::Document((*id).to_owned()))
                .collect(),
            bytes: documents::write(documents).into_bytes(),
        })
        .collect();
    parts.extend(whole.families.iter().flat_map(|f| family_parts(f, &ranks)));
    parts.extend(bible_parts(&whole.books));
    parts.push(Part {
        name: "rohy-baiboly".into(),
        holdings: vec![Holding::VerseLinks],
        bytes: links::write_verses(&whole.verse_links, &ranks),
    });
    let hymnals = whole.families.iter().flat_map(|(hymnals, _)| hymnals);
    let catalog = serde_json::to_string(&Catalog {
        hymnals: hymnals.map(|(hymnal, _)| hymnal.clone()).collect(),
        parts: parts
            .iter()
            .map(|part| (part.name.clone(), part.holdings.clone()))
            .collect(),
        books,
        sizes,
    })
    .map_err(|e| RepositoryError(e.to_string()))?;
    let base = documents::write(shared.into_iter().chain([(DOCUMENT, catalog.as_str())]));
    let mut packed = vec![(BASE.to_owned(), squeeze::pack(base.as_bytes())?)];
    for part in parts {
        packed.push((part.name, squeeze::pack(&part.bytes)?));
    }
    Ok(packed)
}
