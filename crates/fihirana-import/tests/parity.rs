//! L’app web et l’app Android répondent la même chose ; à lancer après un import, vrai ou d’essai :
//! `cargo test --release -p fihirana-import --test parity -- --ignored`

use fihirana_core::echoes::EchoRepository;
use fihirana_core::model::SearchResults;
use fihirana_core::reference::Range;
use fihirana_core::repository::ContentRepository;
use fihirana_parts::{PartsRepository, Shelves};
use fihirana_store::SqliteRepository;
use std::collections::BTreeSet;
use std::fs;
use std::path::PathBuf;
use std::sync::Arc;

const SEARCHES: [&str; 14] = [
    "fitiavana",
    "Jesosy",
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
                let sung: BTreeSet<_> =
                    sung.into_iter().map(|e| (e.book, e.chapter, e.n)).collect();
                (sung, store.kindred_hymns(&hymnal.id, hymn.number).unwrap())
            };
            assert_eq!(asked(&android), asked(&web), "{} {}", hymnal.id, hymn.mark);
        }
    }
    let church = ["ffpm", "fanampiny", "antema", "flm"].map(str::to_owned);
    android.show_only(&church).unwrap();
    web.show_only(&church).unwrap();
    for book in android.books().to_vec() {
        for chapter in 1..=book.chapters {
            let range = Range::chapter(&book.id, chapter);
            let asked = |store: &dyn EchoRepository| {
                let echoes = store.echoes_of(&range).unwrap();
                let echoes: BTreeSet<_> = echoes
                    .into_iter()
                    .map(|e| (e.book, e.chapter, e.n))
                    .collect();
                let singing: BTreeSet<_> =
                    store.hymns_singing(&range).unwrap().into_iter().collect();
                (echoes, singing)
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
        ["ffpm", "fanampiny", "antema", "flm"],
        ["vh", "fh", "hh", "katolika"],
    ];
    for church in churches {
        let church = church.map(str::to_owned);
        android.show_only(&church).unwrap();
        web.show_only(&church).unwrap();
        for query in SEARCHES {
            let a = android.search(query, 100).unwrap();
            let w = web.search(query, 100).unwrap();
            let groups = |r: SearchResults| [r.hymns, r.prayers, r.verses];
            for (a, w) in groups(a).into_iter().zip(groups(w)) {
                assert_eq!(a.total, w.total, "{query}");
                for (a, w) in a.hits.iter().zip(&w.hits) {
                    assert_eq!(a, w, "{query}");
                }
            }
        }
    }
}
