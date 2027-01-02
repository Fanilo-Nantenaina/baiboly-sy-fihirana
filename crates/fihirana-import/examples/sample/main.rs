//! Un contenu inventé, de la forme du vrai : de quoi construire l’app et l’essayer sans les textes.
//! `cargo run -p fihirana-import --example sample -- content`

mod churches;
mod words;

use churches::{Documents, add_rites, documents, prayer_book};
use fihirana_core::reference::BookIndex;
use fihirana_import::bible::books::BOOKS;
use fihirana_import::bible::model::{Book, Chapter, Verse};
use fihirana_import::echoes::{self, Family};
use fihirana_import::hymns::katolika::{self, Collection};
use fihirana_import::hymns::model::{Hymn, Hymnal, Stanza};
use fihirana_import::liturgy_sources::Library;
use fihirana_import::report::Report;
use fihirana_import::{churches as catalog, pack, parts};
use serde_json::json;
use std::path::{Path, PathBuf};
use std::{env, fs, process};
use words::Words;

type Res<T> = Result<T, Box<dyn std::error::Error>>;

const CHAPTERS: u32 = 4;
const VERSES: u32 = 17;
const JOHN_3_16: &str = "Fa toy izao no nitiavan’Andriamanitra izao tontolo izao.";
const HYMNALS: [(&str, &str, &str, u32); 3] = [
    ("ffpm", "Fihirana FFPM", "ffpm", 830),
    ("fanampiny", "Fihirana Fanampiny", "ff", 54),
    ("antema", "Antema", "ant", 12),
];
const AUTHOR: &str = "W.E. Cousins";
const CATHOLIC_THEMES: [&str; 13] = [
    "Fiaviana",
    "Noely",
    "Karemy",
    "Paka",
    "Fanahy Masina",
    "Vavaka maraina",
    "Vavaka hariva",
    "Fidirana",
    "Fanolorana",
    "Komonio",
    "Fisaorana",
    "Fanirahana",
    "Masina Maria",
];
const CATHOLIC_HYMNS: u32 = 60;

fn books(words: &mut Words) -> Vec<Book> {
    let mut chapter = |book: &str, n: u32| Chapter {
        n,
        verses: (1..=VERSES)
            .map(|verse| Verse {
                n: verse,
                text: match (book, n, verse) {
                    ("JHN", 3, 16) => JOHN_3_16.into(),
                    _ => words.sentence(12),
                },
                heading: (verse == 1).then(|| words.sentence(3)),
                notes: Vec::new(),
                breaks: Vec::new(),
            })
            .collect(),
    };
    let books = BOOKS.iter().enumerate();
    books
        .map(|(rank, meta)| Book {
            id: meta.osis,
            order: rank + 1,
            testament: if rank < 39 { "OT" } else { "NT" },
            name: meta.name,
            title: meta.name.into(),
            abbrev: meta.abbrev,
            aliases: meta.aliases,
            chapters: (1..=CHAPTERS).map(|n| chapter(meta.osis, n)).collect(),
        })
        .collect()
}

fn hymn(number: u32, words: &mut Words) -> Hymn {
    let stanzas: Vec<Stanza> = (1..=3)
        .map(|n| Stanza {
            n,
            heading: None,
            lines: (0..4).map(|_| words.sentence(5)).collect(),
            refrain_after: number.is_multiple_of(2),
        })
        .collect();
    Hymn {
        number,
        section: None,
        title: None,
        subtitle: None,
        note: None,
        author: number.is_multiple_of(4).then(|| AUTHOR.into()),
        first_line: stanzas[0].lines[0].clone(),
        stanzas,
        refrain: number.is_multiple_of(2).then(|| vec![words.sentence(4)]),
        refrain_first: false,
        twin: false,
        also: Vec::new(),
    }
}

fn hymnals(words: &mut Words) -> Vec<Hymnal> {
    let hymnal = |(id, name, abbrev, count): (&'static str, _, _, u32)| Hymnal {
        id,
        name,
        abbrev,
        paged: false,
        hymns: (1..=count).map(|n| hymn(n, words)).collect(),
    };
    HYMNALS.into_iter().map(hymnal).collect()
}

/// Un chant sur trois est aussi dans un second livre.
fn catholic(words: &mut Words, report: &mut Report) -> Res<Collection> {
    let raw = (1..=CATHOLIC_HYMNS).map(|id| {
        let mut books = vec![("vh", id)];
        if id.is_multiple_of(3) {
            books.push(("fh", id));
        }
        json!({
            "id": id,
            "title": words.sentence(4),
            "books": if id.is_multiple_of(7) { Vec::new() } else { books },
            "categories": [CATHOLIC_THEMES[id as usize % CATHOLIC_THEMES.len()]],
            "text": format!("1. {}<br>{}", words.sentence(5), words.sentence(5)),
        })
    });
    let raw: Vec<katolika::RawHymn> = serde_json::from_value(raw.collect())?;
    Ok(katolika::collect(&raw, report))
}

fn write(out: &Path) -> Res<()> {
    let mut words = Words::default();
    let mut report = Report::default();
    let books = books(&mut words);
    let hymnals = hymnals(&mut words);
    let catholic = catholic(&mut words, &mut report)?;
    let ids: Vec<&str> = catholic.hymnals.iter().map(|hymnal| hymnal.id).collect();
    let mut profiles = catalog::profiles(&ids, &catholic.themes);
    add_rites(&mut profiles, &mut report);
    let index = BookIndex::new(&echoes::names(&books));
    let library = Library {
        books: &books,
        index: &index,
        hymnal: hymnals.first(),
    };
    let documents: Documents = documents(&profiles, &library, &mut words, &mut report)?;
    let prayers: Vec<_> = profiles
        .iter()
        .map(|profile| {
            let book = prayer_book(&library, &mut words, &mut report);
            (profile.id.clone(), book)
        })
        .collect();
    let echoes = echoes::find(
        &books,
        &[
            Family {
                hymnals: &hymnals,
                sundays: &[],
                copies: &[],
            },
            Family {
                hymnals: &catholic.hymnals,
                sundays: &[],
                copies: &catholic.copies,
            },
        ],
    );
    let contents = parts::Contents {
        books: &books,
        families: &[(&hymnals, &[]), (&catholic.hymnals, &catholic.copies)],
        prayer_books: &prayers,
        documents: &documents,
        echoes: &echoes,
    };
    fs::create_dir_all(out)?;
    pack::write(&out.join("fihirana.sqlite"), &contents)?;
    parts::write(&out.join("web"), &contents)?;
    Ok(())
}

/// Les vrais textes sont au même endroit sur le poste qui les importe.
fn main() {
    let Some(out) = env::args_os().nth(1).map(PathBuf::from) else {
        eprintln!("usage : sample <dossier-sortie>");
        process::exit(2);
    };
    if out.exists() {
        eprintln!("{} existe déjà : rien n’est écrit", out.display());
        process::exit(1);
    }
    if let Err(e) = write(&out) {
        eprintln!("erreur : {e}");
        process::exit(1);
    }
}
