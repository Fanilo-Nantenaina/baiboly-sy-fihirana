//! L’app web et l’app Android répondent la même chose ; à lancer après un import, vrai ou d’essai :
//! `cargo test --release -p fihirana-import --test parity -- --ignored`

use fihirana_core::echoes::{self, EchoRepository};
use fihirana_core::model::SearchResults;
use fihirana_core::naming::Name;
use fihirana_core::reference::Range;
use fihirana_core::repository::{ContentRepository, SourceChoice};
use fihirana_parts::{PartsRepository, Shelves};
use fihirana_store::SqliteRepository;
use std::fs;
use std::path::PathBuf;
use std::sync::Arc;

const SEARCHES: [&str; 24] = [
    "fitiavana",
    "Jesosy",
    "Jesoa",
    "ry Jesoanay",
    "Jesosinay",
    "jesos",
    "ny",
    "andriamanitra",
    "Zanahary",
    "hazo fijaliana",
    "tsara indrindra",
    "ray aman-dreny",
    "mino an",
    "famonjena sy",
    "Fanahy Masina",
    "aleloia",
    "Pentekôsta",
    "Mitsangàna ô",
    "an’i Jesosy",
    "tamin'ny andro",
    "12",
    "ffpm 7",
    "xyz",
    "a",
];
const DOCUMENTS: [&str; 6] = [
    "profiles",
    "andininy",
    "perikopa/fjkm",
    "vavaka/flm",
    "litorjia/katolika",
    "tsy misy",
];

fn content(path: &str) -> PathBuf {
    PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("../../content")
        .join(path)
}

fn both() -> (SqliteRepository, PartsRepository) {
    let list = fs::read_to_string(content("web/parts.json")).unwrap();
    let list: serde_json::Value = serde_json::from_str(&list).unwrap();
    let read = |name: &str| {
        let file = list[name]["file"].as_str().unwrap();
        fs::read(content("web").join(file)).unwrap()
    };
    let shelves = Shelves::open(&read("base")).unwrap();
    for (name, _) in shelves.catalog().parts.clone() {
        shelves.load(&name, &read(&name)).unwrap();
    }
    (
        SqliteRepository::open(&content("fihirana.sqlite")).unwrap(),
        PartsRepository::new(Arc::new(shelves)),
    )
}

#[test]
#[ignore = "lit le contenu importé"]
fn every_text_is_the_same() {
    let (android, web) = both();
    assert_eq!(android.books(), web.books());
    assert_eq!(android.hymnals().unwrap(), web.hymnals().unwrap());
    assert_eq!(
        android.chapter_sizes().unwrap(),
        web.chapter_sizes().unwrap()
    );
    for book in android.books() {
        for chapter in 0..=book.chapters + 1 {
            let range = Range::chapter(&book.id, chapter);
            let passage = android.passage(&range).unwrap();
            assert_eq!(passage, web.passage(&range).unwrap());
            assert_eq!(android.holds(&range), web.holds(&range));
        }
        for (from, to) in [
            ((1, Some(2)), (1, Some(4))),
            ((1, Some(20)), (2, Some(3))),
            ((1, None), (3, None)),
            ((book.chapters, Some(1)), (book.chapters, Some(400))),
            ((book.chapters, Some(300)), (book.chapters, Some(301))),
        ] {
            let book = book.id.clone();
            let range = Range { book, from, to };
            let passage = android.passage(&range).unwrap();
            assert_eq!(passage, web.passage(&range).unwrap(), "{range:?}");
            assert_eq!(android.holds(&range), web.holds(&range), "{range:?}");
        }
    }
    for hymnal in android.hymnals().unwrap() {
        let index = android.hymn_index(&hymnal.id).unwrap();
        assert_eq!(index, web.hymn_index(&hymnal.id).unwrap());
        for number in index.iter().map(|hymn| hymn.number).chain([0, 999_999]) {
            let asked = |store: &dyn ContentRepository| {
                let hymn = store.hymn(&hymnal.id, number).unwrap();
                (hymn, store.hymn_neighbors(&hymnal.id, number).unwrap())
            };
            assert_eq!(asked(&android), asked(&web), "{} {number}", hymnal.id);
        }
    }
    for id in DOCUMENTS {
        assert_eq!(android.document(id).unwrap(), web.document(id).unwrap());
    }
}

#[test]
#[ignore = "lit le contenu importé"]
fn every_link_is_the_same() {
    let (mut android, mut web) = both();
    for hymnal in android.hymnals().unwrap() {
        for hymn in android.hymn_index(&hymnal.id).unwrap() {
            let asked = |store: &dyn EchoRepository| {
                let sung = store.verses_sung(&hymnal.id, hymn.number).unwrap();
                let sung = echoes::passages(&sung, &[]);
                (sung, store.kindred_hymns(&hymnal.id, hymn.number).unwrap())
            };
            assert_eq!(asked(&android), asked(&web), "{} {}", hymnal.id, hymn.mark);
        }
    }
    let church = ["ffpm", "fanampiny", "antema", "flm"].map(str::to_owned);
    android.show_only(&church, Name::Jesosy).unwrap();
    web.show_only(&church, Name::Jesosy).unwrap();
    for book in android.books().to_vec() {
        for chapter in 1..=book.chapters {
            let range = Range::chapter(&book.id, chapter);
            let asked = |store: &dyn EchoRepository| {
                let echoes = echoes::passages(&store.echoes_of(&range).unwrap(), &[]);
                (echoes, store.hymns_singing(&range).unwrap())
            };
            assert_eq!(asked(&android), asked(&web), "{} {chapter}", book.id);
        }
    }
}

#[test]
#[ignore = "lit le contenu importé"]
fn every_search_is_the_same() {
    let (mut android, mut web) = both();
    let churches = [
        (["ffpm", "fanampiny", "antema", "flm"], Name::Jesosy),
        (["ffpm", "fanampiny", "antema", "fjkm"], Name::Jesoa),
        (["vh", "fh", "hh", "katolika"], Name::Jesoa),
    ];
    for (church, name) in churches {
        let church = church.map(str::to_owned);
        android.show_only(&church, name).unwrap();
        web.show_only(&church, name).unwrap();
        for query in SEARCHES {
            let a = android.search(query, 100).unwrap();
            let w = web.search(query, 100).unwrap();
            let groups = |r: SearchResults| [r.hymns, r.prayers, r.verses];
            for (a, w) in groups(a).into_iter().zip(groups(w)) {
                assert_eq!(a.total, w.total, "{query}");
                assert_eq!(a.hits.len(), w.hits.len(), "{query}");
                for (a, w) in a.hits.iter().zip(&w.hits) {
                    assert_eq!(a, w, "{query}");
                }
            }
        }
    }
}
