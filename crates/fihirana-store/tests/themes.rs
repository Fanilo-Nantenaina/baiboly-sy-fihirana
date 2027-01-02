use fihirana_core::calendar::{Celebration, Date};
use fihirana_core::lectionary::{DayOffice, DayReadings, NamedReading, Reading};
use fihirana_core::moments::{Moment, MomentHymns};
use fihirana_core::profile::Profile;
use fihirana_core::themes::{HymnTheme, SEASON, ThemeEntries, WORD, proposed};
use fihirana_store::{SqliteRepository, schema};
use rusqlite::{Connection, params};

fn repository() -> SqliteRepository {
    let db = Connection::open_in_memory().unwrap();
    db.execute_batch(schema::SQL).unwrap();
    db.execute(
        "INSERT INTO hymnals VALUES ('ffpm', 0, 'Fihirana FFPM', 'ffpm', 0)",
        [],
    )
    .unwrap();
    for n in [53, 54, 328, 329, 701] {
        db.execute(
            "INSERT INTO hymns VALUES ('ffpm', ?1, NULL, NULL, NULL, NULL, NULL, ?2, NULL, '[]', 0, 0)",
            params![n, format!("Hira {n}")],
        )
        .unwrap();
    }
    SqliteRepository::with(db).unwrap()
}

fn hymns(numbers: &[u32]) -> Vec<(String, u32)> {
    numbers.iter().map(|n| ("ffpm".into(), *n)).collect()
}

fn profile() -> Profile {
    Profile {
        hymnals: vec!["ffpm".into()],
        moments: vec![MomentHymns {
            moment: Moment::Christmas,
            title: "Ny fahaterahany".into(),
            hymns: hymns(&[53, 54]),
        }],
        themes: vec![HymnTheme {
            id: "parting".into(),
            title: "Firavana".into(),
            hymns: hymns(&[328, 329, 330]),
        }],
        ..Profile::default()
    }
}

fn day(month: u32, day: u32, hymns: Vec<u32>) -> DayReadings {
    DayReadings {
        celebration: Celebration {
            date: Date::new(2026, month, day),
            name: "Alahady".into(),
            liturgical_year: 2026,
        },
        theme: None,
        office: DayOffice::default(),
        cycle: None,
        series: 1,
        readings: vec![NamedReading {
            reading: Reading {
                hymns,
                ..Reading::default()
            },
            ..NamedReading::default()
        }],
        notes: vec![],
        groups: vec![],
    }
}

fn numbers(theme: &ThemeEntries) -> Vec<&str> {
    theme.entries.iter().map(|e| &*e.query).collect()
}

#[test]
fn a_place_draws_from_the_day_the_season_and_the_hymnal() {
    let sunday = day(12, 27, vec![701, 328, 701]);
    let all = proposed(&repository(), &profile(), &sunday, &[]).unwrap();
    let ids: Vec<&str> = all.iter().map(|theme| &*theme.id).collect();
    assert_eq!(ids, [WORD, SEASON, "parting"]);
    assert_eq!(numbers(&all[0]), ["ffpm 701", "ffpm 328"]);
    assert_eq!(numbers(&all[1]), ["ffpm 53", "ffpm 54"]);
    assert_eq!(numbers(&all[2]), ["ffpm 328", "ffpm 329"]);
    assert_eq!(all[2].entries[0].detail.as_deref(), Some("Hira 328"));
}

#[test]
fn an_ordinary_sunday_has_no_season() {
    let all = proposed(&repository(), &profile(), &day(8, 2, vec![]), &[]).unwrap();
    assert!(all.iter().all(|theme| theme.id != SEASON));
}
