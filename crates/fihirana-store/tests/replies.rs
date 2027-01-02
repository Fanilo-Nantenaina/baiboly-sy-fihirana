use fihirana_core::annotations::{Annotation, MarkColor, in_book_order};
use fihirana_core::lectionary::SeriesLectionary;
use fihirana_core::model::Answer;
use fihirana_core::plan::{self, Pace, PlanSpec, draft};
use fihirana_core::query::{Reply, Scope, reply};
use fihirana_core::quote::{self, VerseId};
use fihirana_core::reference::BookIndex;
use fihirana_core::related::{self, Kinship, Pairings};
use fihirana_core::shelf::{Collection, Entry, Openings, Shelf};
use fihirana_store::{SqliteRepository, schema};
use rusqlite::{Connection, params};

fn repository() -> SqliteRepository {
    let db = Connection::open_in_memory().unwrap();
    db.execute_batch(schema::SQL).unwrap();
    for (id, ord, name, abbrev, chapters) in
        [("JHN", 1, "Jaona", "Jao", 2), ("ACT", 2, "Asa", "Asa", 1)]
    {
        db.execute(
            "INSERT INTO books VALUES (?1, ?2, 'NT', ?3, ?3, ?4, '[]', ?5)",
            params![id, ord, name, abbrev, chapters],
        )
        .unwrap();
        for chapter in 1..=chapters {
            for n in 1..=4 {
                let text = format!("fitiavana {id} {chapter} {n}");
                db.execute(
                    "INSERT INTO verses VALUES (?1, ?2, ?3, ?4, NULL, NULL, NULL)",
                    params![id, chapter, n, text],
                )
                .unwrap();
                db.execute(
                    "INSERT INTO search VALUES ('verse', ?1, ?1, ?2)",
                    params![format!("{abbrev} {chapter}:{n}"), text],
                )
                .unwrap();
            }
        }
    }
    db.execute(
        "INSERT INTO hymnals VALUES ('ffpm', 0, 'Fihirana FFPM', 'ffpm', 0)",
        [],
    )
    .unwrap();
    for n in [1, 2, 4] {
        db.execute(
            "INSERT INTO hymns VALUES ('ffpm', ?1, NULL, NULL, NULL, NULL, NULL, ?2, NULL, '[]', 0, 0)",
            params![n, format!("Hira {n}")],
        )
        .unwrap();
        db.execute(
            "INSERT INTO search VALUES ('hymn', ?1, ?1, 'fitiavana')",
            [format!("ffpm {n}")],
        )
        .unwrap();
    }
    db.execute_batch(
        "INSERT INTO verse_echoes VALUES ('JHN', 1, 1, 'ACT', 1, 2, 0.6), ('JHN', 1, 2, 'ACT', 1, 3, 0.4);
         INSERT INTO hymn_echoes VALUES ('ffpm', 2, 'JHN', 1, 2, 0.5);
         INSERT INTO kindred_hymns VALUES ('ffpm', 2, 0, 'ffpm', 4), ('ffpm', 2, 1, 'ffpm', 1);",
    )
    .unwrap();
    SqliteRepository::with(db).unwrap()
}

fn ask(input: &str) -> Reply {
    reply(&repository(), "ffpm", input, Scope::All).unwrap()
}

fn around(input: &str) -> (Option<String>, Option<String>) {
    let reply = ask(input);
    (reply.previous.map(|e| e.query), reply.next.map(|e| e.query))
}

fn some(s: &str) -> Option<String> {
    Some(s.to_owned())
}

#[test]
fn hymn_neighbors_skip_missing_numbers() {
    assert_eq!(around("2"), (some("ffpm 1"), some("ffpm 4")));
    assert_eq!(around("4"), (some("ffpm 2"), None));
}

#[test]
fn chapters_continue_into_the_next_book() {
    assert_eq!(around("Jao 2"), (some("Jaona 1"), some("Asa 1")));
    assert_eq!(around("Asa 1"), (some("Jaona 2"), None));
    assert_eq!(around("Jao 2:1-3"), (None, None));
}

#[test]
fn entries_reopen_the_same_answer() {
    for input in ["2", "Jao 1:2-3 ; Asa 1:4", "Jao 2"] {
        let first = ask(input);
        let entry = first.entry.clone().unwrap();
        assert_eq!(ask(&entry.query), first);
    }
}

#[test]
fn saved_previews_follow_the_corrected_text() {
    let entry = |query: &str, detail: Option<&str>| Entry {
        query: query.into(),
        label: query.into(),
        detail: detail.map(Into::into),
    };
    let shelf = Shelf {
        favorites: vec![entry("Jaona 2:3-4", Some("fitia vana"))],
        history: vec![
            entry("ffpm 2", Some("Hi ra")),
            entry("Jaona 2", Some("fitia vana")),
        ],
        collections: vec![Collection {
            id: 1,
            name: "Alahady".into(),
            entries: vec![entry("ffpm 1", None), entry("Tobia 4:5", Some("Sitraka"))],
        }],
    };
    let shelf = Openings::default()
        .renewed(&repository(), "ffpm", shelf)
        .unwrap();
    let previews = |entries: &[Entry]| -> Vec<Option<String>> {
        entries.iter().map(|e| e.detail.clone()).collect()
    };
    assert_eq!(previews(&shelf.favorites), [some("fitiavana JHN 2 3")]);
    assert_eq!(
        previews(&shelf.history),
        [some("Hira 2"), some("fitiavana JHN 2 1")]
    );
    assert_eq!(
        previews(&shelf.collections[0].entries),
        [None, some("Sitraka")]
    );
}

#[test]
fn search_keeps_both_kinds_with_totals() {
    let Answer::Search(results) = ask("Fitiavana").answer else {
        panic!("recherche attendue");
    };
    assert_eq!((results.hymns.total, results.verses.total), (3, 12));
    assert!(results.verses.hits[0].snippet.contains('\u{2}'));
}

#[test]
fn quotes_group_selected_verses() {
    let id = |book: &str, chapter, n| VerseId {
        book: book.into(),
        chapter,
        n,
    };
    let selection = [
        id("ACT", 1, 1),
        id("JHN", 1, 4),
        id("JHN", 1, 2),
        id("JHN", 1, 1),
    ];
    let quote = quote::verses(&repository(), &selection).unwrap();
    assert_eq!(quote.entry.label, "Jaona 1:1-2, 4\u{202f}; Asa 1:1");
    assert!(
        quote
            .text
            .starts_with("1 fitiavana JHN 1 1\n2 fitiavana JHN 1 2\n4 ")
    );
    assert!(matches!(
        ask(&quote.entry.query).answer,
        Answer::Passages(p) if p.len() == 3
    ));
}

fn board(input: &str) -> Option<(Vec<String>, Vec<String>)> {
    match ask(input).answer {
        Answer::Board(b) => Some((b.entries.into_iter().map(|e| e.query).collect(), b.missing)),
        _ => None,
    }
}

#[test]
fn a_board_lists_hymns_and_passages_in_order() {
    let list = |parts: &[&str]| parts.iter().map(|p| p.to_string()).collect::<Vec<_>>();
    assert_eq!(
        board("4 2 Jao 1:2 1"),
        Some((list(&["ffpm 4", "ffpm 2", "Jaona 1:2", "ffpm 1"]), vec![]))
    );
    assert_eq!(
        board("4, 3 ; Jao 2"),
        Some((list(&["ffpm 4", "Jaona 2"]), list(&["Fihirana FFPM 3"])))
    );
    assert_eq!(
        board("Jao 1 ; 4"),
        Some((list(&["Jaona 1", "ffpm 4"]), vec![]))
    );
    for other in ["4", "Jao 1 ; 2", "2 andro", "3 5"] {
        assert_eq!(board(other), None, "{other}");
    }
    let first = ask("4 2");
    assert_eq!(ask(&first.entry.clone().unwrap().query), first);
}

#[test]
fn a_tab_only_answers_with_its_own_content() {
    let within = |input: &str, scope| reply(&repository(), "ffpm", input, scope).unwrap().answer;
    assert!(matches!(within("2", Scope::Hymns), Answer::Hymn(_)));
    assert!(matches!(within("Jao 2", Scope::Bible), Answer::Passages(_)));
    for (input, scope) in [("2", Scope::Bible), ("Jao 2", Scope::Hymns)] {
        assert!(matches!(within(input, scope), Answer::Search(_)));
    }
    let Answer::Search(verses) = within("fitiavana", Scope::Bible) else {
        panic!("recherche attendue");
    };
    assert_eq!((verses.hymns.total, verses.verses.total), (0, 12));
}

#[test]
fn plan_steps_open_from_the_search_bar() {
    let spec = PlanSpec {
        scope: plan::Scope::Bible,
        pace: Pace::ChaptersPerDay(3),
    };
    let steps = draft(&repository(), &spec).unwrap().steps;
    assert_eq!(steps.len(), 1);
    assert_eq!(steps[0].verses, 12);
    let entry = ask(&steps[0].query).entry.unwrap();
    assert_eq!(entry.query, steps[0].query);
}

#[test]
fn annotations_follow_the_order_of_the_bible() {
    let on = |book: &str, chapter, n| Annotation {
        book: book.into(),
        chapter,
        n,
        color: Some(MarkColor::Yellow),
        note: None,
        updated: 0,
    };
    let sorted = in_book_order(
        &repository(),
        vec![
            on("ACT", 1, 1),
            on("JHN", 1, 2),
            on("???", 1, 1),
            on("JHN", 1, 1),
            on("JHN", 1, 99),
        ],
    )
    .unwrap();
    let places: Vec<_> = sorted
        .iter()
        .map(|v| (v.annotation.book.as_str(), v.annotation.n))
        .collect();
    assert_eq!(places, [("JHN", 1), ("JHN", 2), ("ACT", 1)]);
    assert_eq!(sorted[1].label, "Jaona 1:2");
    assert_eq!(sorted[1].text, "fitiavana JHN 1 2");
}

fn related(input: &str) -> Vec<(Kinship, Vec<String>)> {
    let store = repository();
    let pairings = Pairings::new(&SeriesLectionary::new(vec![]), &BookIndex::new(&[]));
    related::around(&store, &store, &pairings, "ffpm", input)
        .unwrap()
        .into_iter()
        .map(|r| (r.kind, r.entries.into_iter().map(|e| e.query).collect()))
        .collect()
}

#[test]
fn a_reading_leads_to_what_resembles_it() {
    let list = |items: &[&str]| items.iter().map(|i| i.to_string()).collect::<Vec<_>>();
    assert_eq!(
        related("Jao 1"),
        [
            (Kinship::Parallels, list(&["Asa 1:2-3"])),
            (Kinship::Hymns, list(&["ffpm 2"])),
        ]
    );
    assert_eq!(
        related("2"),
        [
            (Kinship::Sung, list(&["Jaona 1:2"])),
            (Kinship::Kindred, list(&["ffpm 4", "ffpm 1"])),
        ]
    );
    assert!(related("Jao 2").is_empty());
}
