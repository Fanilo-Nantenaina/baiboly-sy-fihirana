use fihirana_core::liturgy::{Step, Voice};
use fihirana_core::model::Answer;
use fihirana_core::naming::Name;
use fihirana_core::prayers::{Prayer, PrayerGroup, document};
use fihirana_core::query::{Reply, Scope, reply};
use fihirana_core::repository::SourceChoice;
use fihirana_store::{SqliteRepository, schema};
use rusqlite::{Connection, params};

const PRAYERS: [(&str, &str); 2] = [
    ("rainay", "Rainay Izay any an-danitra"),
    ("apostolika", "Mino an’Andriamanitra aho"),
];

fn prayer(id: &str, line: &str) -> Prayer {
    Prayer {
        id: id.into(),
        title: format!("Vavaka {id}"),
        steps: vec![Step {
            voice: Voice::Prayer,
            lines: vec![line.into()],
            sung: false,
            key: None,
            gestures: vec![],
            links: vec![],
            tune: None,
            speaker: None,
        }],
        ..Prayer::default()
    }
}

fn repository() -> SqliteRepository {
    let db = Connection::open_in_memory().unwrap();
    db.execute_batch(schema::SQL).unwrap();
    for church in ["fjkm", "flm"] {
        let group = PrayerGroup {
            title: "Vavaka".into(),
            prayers: PRAYERS.map(|(id, line)| prayer(id, line)).into(),
        };
        db.execute(
            "INSERT INTO documents VALUES (?1, ?2)",
            params![
                document(church),
                serde_json::to_string(&vec![group]).unwrap()
            ],
        )
        .unwrap();
        for (id, line) in PRAYERS {
            db.execute(
                "INSERT INTO search VALUES ('prayer', ?1, ?2, ?3)",
                params![format!("{church} {id}"), id, line],
            )
            .unwrap();
        }
    }
    SqliteRepository::with(db).unwrap()
}

fn ask(store: &SqliteRepository, input: &str, scope: Scope) -> Reply {
    reply(store, "ffpm", input, scope).unwrap()
}

#[test]
fn a_prayer_opens_from_its_church_and_name() {
    let reply = ask(&repository(), "fjkm apostolika", Scope::All);
    let Answer::Prayer(read) = reply.answer else {
        panic!("prière attendue");
    };
    assert_eq!((&*read.church, &*read.group), ("fjkm", "Vavaka"));
    assert_eq!(read.prayer.id, "apostolika");
    let entry = reply.entry.unwrap();
    assert_eq!(entry.query, "fjkm apostolika");
    assert_eq!(entry.detail.as_deref(), Some("Mino an’Andriamanitra aho"));
    assert_eq!(reply.previous.unwrap().query, "fjkm rainay");
    assert_eq!(reply.next, None);
}

fn found(store: &SqliteRepository, words: &str) -> Vec<String> {
    let Answer::Search(found) = ask(store, words, Scope::All).answer else {
        panic!("recherche attendue");
    };
    let hits = found.prayers.hits.into_iter();
    hits.map(|hit| hit.target).collect()
}

#[test]
fn a_search_finds_the_prayers_of_the_chosen_church() {
    let mut store = repository();
    store
        .show_only(&["ffpm".into(), "flm".into()], Name::Jesosy)
        .unwrap();
    assert_eq!(found(&store, "mino"), ["flm apostolika"]);
    let Answer::Search(verses) = ask(&store, "mino", Scope::Bible).answer else {
        panic!("recherche attendue");
    };
    assert_eq!(verses.prayers.total, 0);
}

#[test]
fn a_prayer_the_church_lacks_is_found_in_the_others() {
    let mut store = repository();
    store.show_only(&["katolika".into()], Name::Jesoa).unwrap();
    let mut targets = found(&store, "mino");
    targets.sort();
    assert_eq!(targets, ["fjkm apostolika", "flm apostolika"]);
}
