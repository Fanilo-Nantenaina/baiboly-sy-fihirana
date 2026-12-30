use fihirana_core::calendar::Date;
use fihirana_core::lectionary::{DatedDay, Direction, NamedReading, Reading, SeriesSetting};
use fihirana_core::repository::RepositoryResult;
use fihirana_library::{Library, PublishedReadings};
use fihirana_store::{SqliteRepository, schema};
use rusqlite::Connection;

const CONTENT: &str = r#"
    INSERT INTO books VALUES ('JHN', 1, 'NT', 'Jaona', 'Jaona', 'Jao', '[]', 2);
    INSERT INTO verses VALUES ('JHN', 1, 1, 'a', NULL, NULL, NULL), ('JHN', 1, 2, 'b', NULL, NULL, NULL),
        ('JHN', 2, 1, 'd', NULL, NULL, NULL);
    INSERT INTO hymnals VALUES ('ffpm', 0, 'Fihirana FFPM', 'ffpm', 0);
    INSERT INTO documents VALUES ('andininy', '[]'), ('perikopa/fjkm', '[]'), ('profiles',
        '[{"id":"fjkm","name":"FJKM","short":"FJKM","hymnals":["ffpm"],
           "lectionary":{"cycle":"dated","title":"Perikopa","document":"perikopa/fjkm"}}]');
"#;

struct Received(Vec<DatedDay>);

impl PublishedReadings for Received {
    fn days(&self, _: &str) -> RepositoryResult<Vec<DatedDay>> {
        Ok(self.0.clone())
    }

    fn checked(&self, _: &str) -> RepositoryResult<Option<Date>> {
        Ok(None)
    }

    fn keep(&self, _: &str, _: Vec<DatedDay>, _: Date) -> RepositoryResult<()> {
        Ok(())
    }
}

fn day(day: u32, references: &[&str]) -> DatedDay {
    let reading = |reference: &&str| NamedReading {
        reading: Reading {
            reference: (*reference).into(),
            ..Default::default()
        },
        ..Default::default()
    };
    DatedDay {
        date: Date::new(2027, 1, day),
        name: "Alahady".into(),
        cause: None,
        theme: None,
        readings: references.iter().map(reading).collect(),
    }
}

#[test]
fn only_the_readings_that_open_are_shown() {
    let db = Connection::open_in_memory().unwrap();
    db.execute_batch(schema::SQL).unwrap();
    db.execute_batch(CONTENT).unwrap();
    let received = Received(vec![
        day(3, &["Jao. 1:1-2", "Jao. 1:1-9", "Jao. 3:1", "Tobia 1:1"]),
        day(10, &["Jao. 1:9"]),
    ]);
    let contents = Box::new(SqliteRepository::with(db).unwrap());
    let library = Library::new(contents, Box::new(received), None).unwrap();
    let shown = |date| {
        let from = Date::new(2027, 1, date);
        let sunday = library.sunday(from, Direction::Forward, SeriesSetting::ANY);
        let sunday = serde_json::to_value(sunday.unwrap()).unwrap();
        let readings = sunday["readings"].as_array().unwrap().clone();
        let references = readings.into_iter().map(|r| r["reference"].clone());
        references.collect::<Vec<_>>()
    };
    assert_eq!(shown(3), ["Jao. 1:1-2"]);
    assert!(shown(10).is_empty());
}
