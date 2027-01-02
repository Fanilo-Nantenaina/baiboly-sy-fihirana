use fihirana_core::calendar::Date;
use fihirana_core::query::Scope;
use fihirana_library::{Library, NothingPublished};
use fihirana_store::{SqliteRepository, schema};
use rusqlite::Connection;

const CONTENT: &str = r#"
    INSERT INTO books VALUES ('JHN', 1, 'NT', 'Jaona', 'Jaona', 'Jao', '[]', 1);
    INSERT INTO verses VALUES ('JHN', 1, 1, 'Ary Jesosy niteny', 'Ny nataon’i Jesosy', NULL, NULL);
    INSERT INTO search VALUES ('verse', 'Jao 1:1', 'Jaona 1:1', 'Ary Jesosy niteny');
    INSERT INTO hymnals VALUES ('ffpm', 0, 'Fihirana FFPM', 'ffpm', 0),
        ('fanampiny', 1, 'Fihirana Fanampiny', 'ff', 0);
    INSERT INTO hymns (hymnal, number, section, first_line, refrain_first, twin, stanzas) VALUES
        ('ffpm', 54, '{"part":"II. JESOSY KRISTY","title":null}', 'Jesosy Mpamonjy', 0, 0,
         '[{"n":1,"lines":["Jesosy Mpamonjy","Jeso tia"],"refrain_after":false}]'),
        ('fanampiny', 5, '{"part":"JESOSY TOMPO","title":null}', 'Jesosy Tompo ô', 0, 0,
         '[{"n":1,"lines":["Jesosy Tompo ô","Jeso tia"],"refrain_after":false}]');
    INSERT INTO search VALUES ('hymn', 'ffpm 54', 'FFPM 54 — Jesosy Mpamonjy', 'Jesosy Mpamonjy niteny'),
        ('hymn', 'fanampiny 5', 'Fanampiny 5 — Jesosy Tompo ô', 'Jesosy Tompo ô niteny');
    INSERT INTO documents VALUES ('perikopa', '[]'),
        ('andininy', '[{"verses":[{"reference":"Jao. 1:1"}]}]'), ('profiles',
        '[{"id":"flm","name":"FLM","short":"FLM","hymnals":["ffpm","fanampiny"],
           "lectionary":{"cycle":"dated","title":"Perikopa","document":"perikopa"}},
          {"id":"fjkm","name":"FJKM","short":"FJKM","hymnals":["ffpm","fanampiny"],"jesoa":true,
           "lectionary":{"cycle":"dated","title":"Perikopa","document":"perikopa"}}]');
"#;

fn library() -> Library {
    let db = Connection::open_in_memory().unwrap();
    db.execute_batch(schema::SQL).unwrap();
    db.execute_batch(CONTENT).unwrap();
    let contents = Box::new(SqliteRepository::with(db).unwrap());
    Library::new(contents, Box::new(NothingPublished), None).unwrap()
}

/// Ce que l’app montre d’un texte ouvert, d’un chant partagé, d’une liste, d’une recherche et du jour.
fn shown(library: &Library, hymnal: &str, number: u32) -> String {
    let asked = |input: &str| {
        let reply = library.ask(input, Scope::All).unwrap();
        serde_json::to_string(&reply).unwrap()
    };
    let index = library.hymn_index(hymnal).unwrap();
    [
        asked(&format!("{hymnal} {number}")),
        library.quote_hymn(hymnal, number).unwrap(),
        serde_json::to_string(&index).unwrap(),
    ]
    .join("\n")
}

fn read(library: &Library) -> String {
    let passage = library.ask("Jao 1:1", Scope::All).unwrap();
    let day = library.daily_verse(Date::new(2027, 1, 3)).unwrap();
    serde_json::to_string(&(passage, day)).unwrap()
}

fn jesoa(text: &str) -> String {
    text.replace("JESOSY", "JESOA").replace("Jesosy", "Jesoa")
}

#[test]
fn each_church_says_the_name_its_own_way() {
    let mut library = library();
    let (verse, supplement) = (read(&library), shown(&library, "fanampiny", 5));
    let common = shown(&library, "ffpm", 54);
    for text in [&verse, &supplement, &common] {
        assert!(text.contains("Jesos") && !text.contains("Jesoa"), "{text}");
    }

    library.choose("fjkm").unwrap();
    assert_eq!(read(&library), jesoa(&verse));
    assert_eq!(shown(&library, "fanampiny", 5), jesoa(&supplement));
    assert_eq!(shown(&library, "ffpm", 54), common);

    library.choose("flm").unwrap();
    assert_eq!(read(&library), verse);
}

#[test]
fn a_search_for_jesoa_finds_both_names() {
    let mut library = library();
    library.choose("fjkm").unwrap();
    let found = library.ask("jesoa niteny", Scope::All).unwrap();
    let found = serde_json::to_string(&found).unwrap();
    for shown in [
        "FFPM 54 — Jesosy",
        "Fanampiny 5 — Jesoa",
        "Ary \\u0002Jesoa\\u0003",
    ] {
        assert!(found.contains(shown), "{shown} : {found}");
    }
}
