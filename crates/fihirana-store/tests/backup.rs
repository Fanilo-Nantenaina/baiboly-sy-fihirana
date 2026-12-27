use fihirana_core::annotations::{AnnotationRepository, MarkColor};
use fihirana_core::backup::{BackupInfo, BackupRepository};
use fihirana_core::calendar::Date;
use fihirana_core::plan::{PlanDraft, PlanRepository, PlanStep};
use fihirana_core::quote::VerseId;
use fihirana_core::shelf::{Entry, Shelf, ShelfRepository};
use fihirana_store::{SqliteAnnotations, SqlitePlans, SqliteShelf};
use rusqlite::Connection;
use std::fs;
use std::path::PathBuf;

struct Folder(PathBuf);

impl Folder {
    fn new(name: &str) -> Self {
        let dir = std::env::temp_dir().join(format!("baiboly-{name}-{}", std::process::id()));
        let _ = fs::remove_dir_all(&dir);
        fs::create_dir_all(&dir).unwrap();
        Self(dir)
    }

    fn path(&self, name: &str) -> PathBuf {
        self.0.join(name)
    }
}

impl Drop for Folder {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

fn entry(query: &str) -> Entry {
    Entry {
        query: query.into(),
        label: query.to_uppercase(),
        detail: None,
    }
}

fn info() -> BackupInfo {
    BackupInfo {
        created: "2026-12-22".into(),
        settings: r#"{"version":2}"#.into(),
    }
}

fn filled(folder: &Folder, name: &str) -> SqliteShelf {
    let shelf = SqliteShelf::open(&folder.path(name)).unwrap();
    shelf.set_favorite(&entry("ffpm 1"), true).unwrap();
    shelf.set_favorite(&entry("ffpm 2"), true).unwrap();
    shelf.record(&entry("Jaona 3")).unwrap();
    shelf
        .create_collection("Alahady", &[entry("ffpm 7")])
        .unwrap();
    shelf
}

fn other(folder: &Folder) -> (SqliteShelf, Shelf) {
    let shelf = SqliteShelf::open(&folder.path("other.sqlite")).unwrap();
    shelf.set_favorite(&entry("Salamo 23"), true).unwrap();
    let content = shelf.shelf().unwrap();
    (shelf, content)
}

#[test]
fn a_backup_restores_everything_it_saved() {
    let folder = Folder::new("round-trip");
    let source = filled(&folder, "user.sqlite");
    let file = folder.path("tahiry");
    source.export(&file, &info()).unwrap();
    source.export(&file, &info()).unwrap();
    let (target, _) = other(&folder);
    assert_eq!(target.inspect(&file).unwrap(), info());
    assert_eq!(target.restore(&file).unwrap(), info());
    assert_eq!(target.shelf().unwrap(), source.shelf().unwrap());
}

#[test]
fn unlisted_tables_travel_too() {
    let folder = Folder::new("generic");
    let schema = "CREATE TABLE groups (id INTEGER PRIMARY KEY, name TEXT);
                  CREATE TABLE days (plan INTEGER REFERENCES groups(id) ON DELETE CASCADE, day INTEGER);";
    let open = |name: &str, rows: &str| {
        let path = folder.path(name);
        drop(SqliteShelf::open(&path).unwrap());
        let db = Connection::open(&path).unwrap();
        db.execute_batch(&format!("{schema}{rows}")).unwrap();
        (SqliteShelf::open(&path).unwrap(), db)
    };
    let (source, _) = open(
        "a.sqlite",
        "INSERT INTO groups VALUES (4, 'Baiboly'); INSERT INTO days VALUES (4, 1), (4, 2);",
    );
    let (target, db) = open("b.sqlite", "INSERT INTO groups VALUES (9, 'Taloha');");
    source.export(&folder.path("tahiry"), &info()).unwrap();
    target.restore(&folder.path("tahiry")).unwrap();
    let count = |sql: &str| db.query_row(sql, [], |r| r.get::<_, i64>(0)).unwrap();
    assert_eq!(count("SELECT id FROM groups"), 4);
    assert_eq!(count("SELECT COUNT(*) FROM days"), 2);
}

fn services(folder: &Folder, name: &str) -> (SqliteShelf, SqlitePlans, SqliteAnnotations) {
    let path = folder.path(name);
    (
        SqliteShelf::open(&path).unwrap(),
        SqlitePlans::open(&path).unwrap(),
        SqliteAnnotations::open(&path).unwrap(),
    )
}

fn start(plans: &SqlitePlans, title: &str, done: usize) {
    let steps = (1..=3)
        .map(|n| PlanStep {
            query: format!("Marka {n}"),
            verses: 20,
        })
        .collect();
    let day = Date::new(2026, 12, 22);
    let title = title.into();
    plans.start(&PlanDraft { title, steps }, day).unwrap();
    plans.mark(done, Some(day)).unwrap();
}

fn verse(n: u32) -> VerseId {
    VerseId {
        book: "JHN".into(),
        chapter: 3,
        n,
    }
}

#[test]
fn plans_and_annotations_are_restored() {
    let folder = Folder::new("plans");
    let file = folder.path("tahiry");
    let (shelf, plans, annotations) = services(&folder, "a.sqlite");
    start(&plans, "Marka", 1);
    annotations
        .set_color(&[verse(16)], Some(MarkColor::Yellow))
        .unwrap();
    annotations.set_note(&verse(16), "Fitiavana").unwrap();
    Connection::open(folder.path("a.sqlite"))
        .unwrap()
        .execute_batch("UPDATE plans SET id = 7; UPDATE plan_done SET plan = 7;")
        .unwrap();
    shelf.export(&file, &info()).unwrap();

    let (target, other_plans, other_annotations) = services(&folder, "b.sqlite");
    start(&other_plans, "Jaona", 2);
    other_annotations.set_note(&verse(1), "Hafa").unwrap();
    target.restore(&file).unwrap();
    assert_eq!(other_plans.plan().unwrap(), plans.plan().unwrap());
    assert!(other_plans.plan().unwrap().unwrap().done[1].is_some());
    assert_eq!(
        other_annotations.annotations().unwrap(),
        annotations.annotations().unwrap()
    );
}

#[test]
fn a_backup_from_before_plans_and_annotations_stays_readable() {
    let folder = Folder::new("before");
    let file = folder.path("tahiry");
    filled(&folder, "old.sqlite")
        .export(&file, &info())
        .unwrap();
    Connection::open(&file)
        .unwrap()
        .execute_batch("DROP TABLE plans; DROP TABLE plan_done; DROP TABLE annotations;")
        .unwrap();
    let (target, plans, annotations) = services(&folder, "new.sqlite");
    start(&plans, "Marka", 0);
    annotations.set_note(&verse(16), "Fitiavana").unwrap();
    let (plan, notes) = (plans.plan().unwrap(), annotations.annotations().unwrap());
    target.restore(&file).unwrap();
    assert_eq!(target.shelf().unwrap().favorites.len(), 2);
    assert_eq!(plans.plan().unwrap(), plan);
    assert_eq!(annotations.annotations().unwrap(), notes);
}

#[test]
fn an_unreadable_plan_is_refused() {
    let folder = Folder::new("bad-plan");
    let file = folder.path("tahiry");
    let (shelf, plans, _) = services(&folder, "a.sqlite");
    start(&plans, "Marka", 0);
    shelf.export(&file, &info()).unwrap();
    Connection::open(&file)
        .unwrap()
        .execute_batch("UPDATE plans SET steps = '['")
        .unwrap();
    let before = plans.plan().unwrap();
    assert!(shelf.restore(&file).is_err());
    assert_eq!(plans.plan().unwrap(), before);
}

#[test]
fn an_older_backup_keeps_what_it_never_knew() {
    let folder = Folder::new("older");
    let file = folder.path("tahiry");
    filled(&folder, "user.sqlite")
        .export(&file, &info())
        .unwrap();
    let old = Connection::open(&file).unwrap();
    old.execute_batch(
        "DROP TABLE collections; ALTER TABLE favorites DROP COLUMN detail;
         CREATE TABLE unknown (x); INSERT INTO unknown VALUES (1);",
    )
    .unwrap();
    drop(old);
    let (target, _) = other(&folder);
    target.create_collection("Noely", &[]).unwrap();
    target.restore(&file).unwrap();
    let shelf = target.shelf().unwrap();
    assert_eq!(shelf.collections[0].name, "Noely");
    assert_eq!(shelf.favorites, [entry("ffpm 2"), entry("ffpm 1")]);
}

#[test]
fn a_refused_file_changes_nothing() {
    let folder = Folder::new("refused");
    let good = folder.path("good");
    filled(&folder, "user.sqlite")
        .export(&good, &info())
        .unwrap();
    let altered = |name: &str, sql: &str| {
        let path = folder.path(name);
        fs::copy(&good, &path).unwrap();
        Connection::open(&path).unwrap().execute_batch(sql).unwrap();
        path
    };
    let text = folder.path("text");
    fs::write(&text, "tsy tahiry").unwrap();
    let truncated = folder.path("truncated");
    let bytes = fs::read(&good).unwrap();
    fs::write(&truncated, &bytes[..bytes.len() / 2]).unwrap();
    let (target, before) = other(&folder);
    for path in [
        text,
        truncated,
        folder.path("absent"),
        folder.path("user.sqlite"),
        altered("foreign", "UPDATE backup_meta SET application = 'hafa'"),
        altered("newer", "UPDATE backup_meta SET format = 99"),
        altered("unreadable", "UPDATE collections SET entries = '{'"),
        altered(
            "incomplete",
            "CREATE TABLE f AS SELECT query, seq FROM favorites;
             DROP TABLE favorites; ALTER TABLE f RENAME TO favorites;",
        ),
    ] {
        assert!(target.restore(&path).is_err(), "{}", path.display());
        assert_eq!(target.shelf().unwrap(), before, "{}", path.display());
    }
}
