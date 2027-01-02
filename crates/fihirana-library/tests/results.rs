use fihirana_core::model::{Answer, HitGroup, Kind};
use fihirana_core::query::Scope;
use fihirana_library::{Library, NothingPublished};
use fihirana_store::{SqliteRepository, schema};
use rusqlite::Connection;

const VERSES: u32 = 250;

fn library() -> Library {
    let db = Connection::open_in_memory().unwrap();
    db.execute_batch(schema::SQL).unwrap();
    db.execute_batch(
        r#"
        INSERT INTO hymnals VALUES ('ffpm', 0, 'Fihirana FFPM', 'ffpm', 0);
        INSERT INTO documents VALUES ('perikopa', '[]'), ('andininy', '[]'), ('profiles',
            '[{"id":"flm","name":"FLM","short":"FLM","hymnals":["ffpm"],
               "lectionary":{"cycle":"dated","title":"Perikopa","document":"perikopa"}}]');
        INSERT INTO search VALUES
            ('hymn', 'ffpm 1', 'FFPM 1 — Andriananahary', 'Andriananahary / Be fitiavana / fitiavana'),
            ('hymn', 'ffpm 2', 'FFPM 2 — Ry fitiavana', 'Ry fitiavana / Avia / mba hitahy / anay izao'),
            ('hymn', 'ffpm 3', 'FFPM 3 — Avia re', 'Hira fitiavana / Avia re'),
            ('hymn', 'ffpm 4', 'FFPM 4 — Mamy', 'Mamy / ny fitiavana');
        "#,
    )
    .unwrap();
    for n in 1..=VERSES {
        let (label, text) = (
            format!("Jaona 1:{n}"),
            "fitiavana ".repeat(n as usize % 7 + 1),
        );
        db.execute(
            "INSERT INTO search VALUES ('verse', ?1, ?1, ?2)",
            [label, text],
        )
        .unwrap();
    }
    let contents = Box::new(SqliteRepository::with(db).unwrap());
    Library::new(contents, Box::new(NothingPublished), None).unwrap()
}

fn targets(group: &HitGroup) -> Vec<&str> {
    group.hits.iter().map(|hit| hit.target.as_str()).collect()
}

#[test]
fn hymns_that_open_with_the_words_come_first_then_by_number() {
    let found = library().more_hits("fitiavana", Kind::Hymns, 0, 0).unwrap();
    assert_eq!(targets(&found), ["ffpm 2", "ffpm 3", "ffpm 1", "ffpm 4"]);
    let opening: Vec<bool> = found.hits.iter().map(|hit| hit.opening).collect();
    assert_eq!(opening, [true, true, false, false]);
}

#[test]
fn verses_follow_the_bible_to_the_last_one() {
    let library = library();
    let Answer::Search(results) = library.ask("fitiavana", Scope::All).unwrap().answer else {
        panic!("recherche attendue");
    };
    let mut read = results.verses.hits;
    while read.len() < VERSES as usize {
        let next = library
            .more_hits(" fitiavana ", Kind::Verses, read.len() as u32, 0)
            .unwrap();
        assert_eq!(next.total, VERSES);
        assert!(!next.hits.is_empty());
        read.extend(next.hits);
    }
    let places: Vec<String> = read.into_iter().map(|hit| hit.target).collect();
    let bible: Vec<String> = (1..=VERSES).map(|n| format!("Jaona 1:{n}")).collect();
    assert_eq!(places, bible);
}

#[test]
fn a_list_already_scrolled_comes_back_at_once_in_whole_pages() {
    let count = |from, to| {
        let found = library()
            .more_hits("fitiavana", Kind::Verses, from, to)
            .unwrap();
        found.hits.len()
    };
    assert_eq!(count(0, 101), 200);
    assert_eq!(count(100, 200), 100);
    assert_eq!(count(100, 201), 150);
    assert_eq!(count(0, u32::MAX), VERSES as usize);
}
