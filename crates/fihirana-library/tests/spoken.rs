use fihirana_core::calendar::Date;
use fihirana_core::query::Scope;
use fihirana_library::{Library, NothingPublished};
use fihirana_store::{SqliteRepository, schema};
use rusqlite::Connection;

const CONTENT: &str = r#"
    INSERT INTO books VALUES ('JHN', 1, 'NT', 'Jaona', 'Jaona', 'Jao', '[]', 1);
    INSERT INTO verses VALUES ('JHN', 1, 1, 'Ary Jesosy niteny', 'Ny nataon’i Jesosy', NULL, NULL);
    INSERT INTO search VALUES ('verse', 'Jao 1:1', 'Jaona 1:1', 'Ary Jesosy niteny'),
        ('verse', 'Ezr 3:2', 'Ezera 3:2', 'Dia niteny Jesoa, zanak’i Jozadaka');
    INSERT INTO hymnals VALUES ('ffpm', 0, 'Fihirana FFPM', 'ffpm', 0),
        ('fanampiny', 1, 'Fihirana Fanampiny', 'ff', 0);
    INSERT INTO hymns (hymnal, number, section, first_line, refrain_first, twin, stanzas) VALUES
        ('ffpm', 54, '{"part":"II. JESOSY KRISTY","title":null}', 'Jesosy Mpamonjy', 0, 0,
         '[{"n":1,"lines":["Jesosy Mpamonjy","Jeso tia"],"refrain_after":false}]'),
        ('fanampiny', 5, '{"part":"JESOSY TOMPO","title":null}', 'Jesosy Tompo ô', 0, 0,
         '[{"n":1,"lines":["Jesosy Tompo ô","Jeso tia"],"refrain_after":false}]'),
        ('ffpm', 753, '{"part":"III. FIAINANA","title":null}', 'Ry Jesoa', 0, 0,
         '[{"n":1,"lines":["Ry Jesoa"],"refrain_after":false}]'),
        ('fanampiny', 14, '{"part":"JESOA TOMPO","title":null}', 'Jesoa, apetraka', 0, 0,
         '[{"n":1,"lines":["Jesoa, apetraka","Jeso ao"],"refrain_after":false}]');
    INSERT INTO search VALUES ('hymn', 'ffpm 54', 'FFPM 54 — Jesosy Mpamonjy', 'Jesosy Mpamonjy niteny'),
        ('hymn', 'fanampiny 5', 'Fanampiny 5 — Jesosy Tompo ô', 'Jesosy Tompo ô niteny'),
        ('hymn', 'ffpm 753', 'FFPM 753 — Ry Jesoa', 'Ry Jesoa niteny'),
        ('hymn', 'fanampiny 14', 'Fanampiny 14 — Jesoa, apetraka', 'Jesoa, apetraka niteny');
    INSERT INTO documents VALUES ('perikopa', '[]'), ('fasana-ffpm', '[{"title":"Eny amin’ny fasana",
        "sections":[{"title":"","steps":[{"voice":"pastor","sung":false,"lines":["Rain’i Jesoa (Jao. 1:1)"],
        "links":[{"line":0,"at":14,"len":8,"query":"Jao 1:1"}]}]}]}]'),
        ('andininy', '[{"verses":[{"reference":"Jao. 1:1"}]}]'), ('profiles',
        '[{"id":"flm","name":"FLM","short":"FLM","hymnals":["ffpm","fanampiny"],
           "rites":[{"id":"fasana","title":"Fasana","document":"fasana-ffpm","group":"Fandevenana"}],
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
    for text in [&verse, &supplement] {
        assert!(text.contains("Jesos") && !text.contains("Jesoa"), "{text}");
    }

    library.choose("fjkm").unwrap();
    assert_eq!(read(&library), jesoa(&verse));
    assert_eq!(shown(&library, "fanampiny", 5), jesoa(&supplement));
    let common = shown(&library, "ffpm", 54);
    assert!(common.contains("JESOSY KRISTY") && common.contains("1. Jesosy Mpamonjy"));

    library.choose("flm").unwrap();
    assert_eq!(read(&library), verse);
}

#[test]
fn no_jesoa_is_left_for_a_church_that_says_jesosy() {
    let mut library = library();
    for (hymnal, number) in [("fanampiny", 14), ("ffpm", 753)] {
        let text = shown(&library, hymnal, number);
        assert!(text.contains("Jesosy") && !text.contains("Jesoa"), "{text}");
        assert!(!text.contains("JESOA"), "{text}");
    }
    let step = &library.rite("fasana").unwrap()[0].sections[0].steps[0];
    assert_eq!(step.lines, ["Rain’i Jesosy (Jao. 1:1)"]);
    assert_eq!((step.links[0].at, step.links[0].len), (15, 8));

    library.choose("fjkm").unwrap();
    assert!(shown(&library, "fanampiny", 14).contains("1. Jesoa, apetraka"));
    assert!(shown(&library, "ffpm", 753).contains("1. Ry Jesoa"));
}

/// Ce qu’une recherche montre, et le nom cherché ne s’y lit que tel qu’il a été tapé.
fn found(church: &str, query: &str) -> String {
    let mut library = library();
    library.choose(church).unwrap();
    serde_json::to_string(&library.ask(query, Scope::All).unwrap()).unwrap()
}

const HYMNS: [&str; 4] = ["FFPM 54", "FFPM 753", "Fanampiny 5 ", "Fanampiny 14"];
const VERSES: [&str; 2] = ["Jaona 1:1", "Ezera 3:2"];

#[test]
fn a_search_finds_only_what_the_screen_shows() {
    for (church, query, shown) in [
        (
            "flm",
            "jesosy niteny",
            [true, true, true, true, true, false],
        ),
        (
            "flm",
            "jesoa niteny",
            [false, false, false, false, false, true],
        ),
        (
            "fjkm",
            "jesosy niteny",
            [true, false, false, false, false, false],
        ),
        (
            "fjkm",
            "jesoa niteny",
            [false, true, true, true, true, true],
        ),
    ] {
        let results = found(church, query);
        for (place, shown) in HYMNS.iter().chain(&VERSES).zip(shown) {
            assert_eq!(
                results.contains(place),
                shown,
                "{church}, {query}, {place} : {results}"
            );
        }
        let other = if query.starts_with("jesoa") {
            "Jesosy"
        } else {
            "Jesoa"
        };
        assert!(!results.contains(other), "{church}, {query} : {results}");
    }
}
