use crate::Res;
use crate::words::Words;
use fihirana_core::calendar::{self, Celebration, Date, roman};
use fihirana_core::daily;
use fihirana_core::lectionary::{Colour, DatedDay, DayOffice, NamedReading, Reading, RomanDay};
use fihirana_core::prayers::PrayerGroup;
use fihirana_core::profile::{self, Profile};
use fihirana_import::liturgy_sources::Library;
use fihirana_import::perikopa::{Series, Sunday};
use fihirana_import::report::Report;
use fihirana_import::solfa::{self, Scores, Tune};
use fihirana_import::{churches, daily as picks, litorjia, prayers, rites};

pub type Documents = Vec<(String, String)>;

const FROM: Date = Date {
    year: 2026,
    month: 11,
    day: 29,
};
/// Assez pour les trois années de la messe.
const DAYS: i64 = 366 * 3;
const PICKS: &str = "== andavanandro\nJaona 3:16\nSalamo 1:1-3\nRomana 2:4\n\
                     == christmas\nLioka 2:10-11\n== advent\nIsaia 2:5\n";
const AMEN: &str = r#"{"key":"C","time":"4/4","mood":"","verses":{},"groups":[{"rows":"SATBw","bars":[
    {"beats":" :|:","lines":[["f","-","-","-"],["d","-","-","-"],["l,","-","-","-"],["f,","-","-","-"],["A-","","",""]]},
    {"beats":" :|:","double":true,"marks":["mafy"],
     "lines":[["m","-","-","-"],["d","-","-","-"],["s,","-","-","-"],["d,","-","-","-"],["mena.","","",""]]}]}]}"#;
const RITES: &str = "==== Batisa\n=== batisa-zaza | Batisan-jaza\n=== batisa-lehibe | Batisan’olon-dehibe\n\
                     ==== Fanambadiana\n=== mariazy | Tsodranom-panambadiana\n";
const SECTIONS: [&str; 11] = [
    "FANOMBOHANA",
    "HIRA",
    "FIAIKEN-KELOKA",
    "FAMELAN-KELOKA",
    "VAKITENY",
    "TORITENY",
    "FANEKENA",
    "RAKITRA",
    "VAVAKA IOMBONANA",
    "TSODRANO",
    "VAVAKA FARANY",
];

fn reading(kind: &str, reference: &str) -> NamedReading {
    NamedReading {
        kind: kind.into(),
        reading: Reading {
            reference: reference.into(),
            hymns: vec![1, 2, 3],
            ..Default::default()
        },
        ..Default::default()
    }
}

fn feasts(celebration: fn(Date) -> Option<Celebration>) -> Vec<Celebration> {
    (0..DAYS)
        .filter_map(|day| celebration(FROM.plus(day)))
        .collect()
}

/// Chaque fête une fois, quelle que soit l’année.
fn names(celebration: fn(Date) -> Option<Celebration>) -> Vec<String> {
    let mut names: Vec<String> = feasts(celebration).into_iter().map(|c| c.name).collect();
    names.sort();
    names.dedup();
    names
}

fn sundays() -> Vec<Sunday> {
    let sunday = |name| Sunday {
        name,
        old_testament: Some("Isaia 1:2-4".into()),
        readings: vec![Series {
            series: vec![1, 2, 3],
            epistle: reading("", "Romana 1:1-5").reading,
            gospels: vec![reading("", "Jaona 3:14-17").reading],
        }],
        office: DayOffice {
            colour: Some(Colour::Green),
            prayer: Some("Andriamanitra ô, henoy izahay. Amena.".into()),
        },
        ..Default::default()
    };
    names(calendar::celebration)
        .into_iter()
        .map(sunday)
        .collect()
}

fn dated() -> Vec<DatedDay> {
    let day = |Celebration { date, name, .. }| DatedDay {
        date,
        name,
        cause: None,
        theme: None,
        readings: vec![
            reading("Testamenta Taloha", "Isaia 1:2-4"),
            reading("Filazantsara", "Jaona 3:14-17"),
        ],
    };
    feasts(calendar::celebration).into_iter().map(day).collect()
}

fn mass() -> Vec<RomanDay> {
    let read = || {
        vec![
            reading("Vakiteny I", "Isaia 1:2-4"),
            reading("Evanjely", "Jaona 3:14-17"),
        ]
    };
    let day = |name| RomanDay {
        name,
        years: [read(), read(), read()],
    };
    names(roman::celebration).into_iter().map(day).collect()
}

/// Un culte assez long pour défiler, dont la dernière partie est courte.
fn service(words: &mut Words) -> String {
    let mut text = String::from("=== FANAO ANDRAVONY\n");
    for (rank, title) in SECTIONS.iter().enumerate() {
        text += &format!("== {}. {title}\n", rank + 1);
        match *title {
            "HIRA" => text += "@ hira: 5:1, 2 ; 7\n",
            "FAMELAN-KELOKA" => text += "@ vavaka\n",
            "VAKITENY" => text += "@ vakiteny: Testamenta Taloha, Epistily, Filazantsara\n",
            "VAVAKA FARANY" => {
                text += "♪ Dô dia C 4/4\nF♪: Amena.\n";
                continue;
            }
            _ => {}
        }
        for speaker in ["P", "F", "P", "PF"] {
            text += &format!(
                "{speaker}: {} / {}\n",
                words.sentence(14),
                words.sentence(12)
            );
        }
    }
    text
}

/// Une Église dont les cérémonies sont rangées sous plusieurs titres.
pub fn add_rites(profiles: &mut [Profile], report: &mut Report) {
    for profile in profiles.iter_mut().filter(|p| p.id == churches::FLM) {
        let rites = rites::parse(&profile.id, RITES, report);
        profile
            .rites
            .extend(rites.into_iter().map(|(rite, _)| rite));
    }
}

/// La seule parole chantée de ce culte, au bout de sa dernière partie.
fn scores() -> Res<Scores> {
    let tune: Tune = serde_json::from_str(AMEN)?;
    Ok(Scores::from([(format!("{}/0", SECTIONS.len() - 1), tune)]))
}

pub fn documents(
    profiles: &[Profile],
    library: &Library,
    words: &mut Words,
    report: &mut Report,
) -> Res<Documents> {
    let verses = picks::parse(PICKS, library.books, library.index, report);
    let mut documents = vec![
        (profile::DOCUMENT.into(), serde_json::to_string(profiles)?),
        (daily::DOCUMENT.into(), serde_json::to_string(&verses)?),
    ];
    for profile in profiles {
        let lectionary = match profile.id.as_str() {
            churches::FLM => serde_json::to_string(&sundays())?,
            churches::FJKM => serde_json::to_string(&dated())?,
            _ => serde_json::to_string(&mass())?,
        };
        documents.push((profile.lectionary.document.clone(), lectionary));
        let liturgy = profile.liturgy.iter().map(|source| &source.document);
        for document in liturgy.chain(profile.rites.iter().map(|rite| &rite.document)) {
            let mut services = litorjia::parse(&service(words), report);
            library.complete(&mut services, report);
            solfa::place(&mut services, vec![scores()?], report);
            documents.push((document.clone(), serde_json::to_string(&services)?));
        }
    }
    Ok(documents)
}

pub fn prayer_book(library: &Library, words: &mut Words, report: &mut Report) -> Vec<PrayerGroup> {
    let text = format!(
        "=== Vavaka andavanandro\n== maraina | Vavaka maraina\nV: {}\n\
         == hariva | Vavaka hariva\nV: {}\n",
        words.sentence(30),
        words.sentence(30),
    );
    prayers::parse(&text, library, report)
}
