//! Églises proposées par l’app : leurs recueils, leurs lectures, leur liturgie.

use crate::hymn_places::{catholic_themes, protestant_themes};
use fihirana_core::echoes::HymnId;
use fihirana_core::lectionary::SeriesSetting;
use fihirana_core::moments::{Moment, MomentHymns};
use fihirana_core::profile::{Cycle, LectionarySource, LiturgySource, Profile, Rite};
use std::collections::BTreeMap;

const MOMENTS: [(Moment, &str, [u32; 2]); 10] = [
    (Moment::Advent, "Ny fihaviany", [37, 52]),
    (Moment::Christmas, "Ny fahaterahany", [53, 82]),
    (Moment::YearEnd, "Amin’ny faran’ny taona", [742, 745]),
    (Moment::NewYear, "Amin’ny taom-baovao", [746, 752]),
    (
        Moment::Passion,
        "Ny fijaliany sy ny fahafatesany",
        [88, 122],
    ),
    (Moment::Easter, "Ny fitsanganany", [123, 146]),
    (Moment::Ascension, "Ny fiakarany", [147, 159]),
    (Moment::Pentecost, "Ny Fanahy Masina", [174, 189]),
    (Moment::Morning, "Amin’ny maraina", [713, 717]),
    (Moment::Evening, "Amin’ny hariva", [718, 726]),
];

/// Thèmes que le site des chants catholiques réserve à un temps de l’année ou du jour.
const THEMES: [(Moment, &str, &str); 7] = [
    (Moment::Advent, "Ny Fiaviana", "Fiaviana"),
    (Moment::Christmas, "Ny Noely", "Noely"),
    (Moment::Passion, "Ny Karemy", "Karemy"),
    (Moment::Easter, "Ny Paka", "Paka"),
    (Moment::Pentecost, "Ny Fanahy Masina", "Fanahy Masina"),
    (Moment::Morning, "Amin’ny maraina", "Vavaka maraina"),
    (Moment::Evening, "Amin’ny hariva", "Vavaka hariva"),
];

/// Relevé sur les lectures FLM publiées de 2019-2020 à 2023-2024 : II, III, I, II, III.
const FLM_SERIES: SeriesSetting = SeriesSetting {
    liturgical_year: 2026,
    series: 3,
};

pub const FFPM: &str = "ffpm";
pub const FLM: &str = "flm";
pub const FJKM: &str = "fjkm";
pub const KATOLIKA: &str = "katolika";

pub type Themes = BTreeMap<String, Vec<(&'static str, u32)>>;

fn protestant_moments() -> Vec<MomentHymns> {
    let numbered = |[first, last]: [u32; 2]| -> Vec<HymnId> {
        (first..=last).map(|n| (FFPM.to_owned(), n)).collect()
    };
    MOMENTS
        .into_iter()
        .map(|(moment, title, hymns)| MomentHymns {
            moment,
            title: title.into(),
            hymns: numbered(hymns),
        })
        .collect()
}

fn catholic_moments(themes: &Themes) -> Vec<MomentHymns> {
    let sung = |theme: &str| -> Option<Vec<HymnId>> {
        let hymns = themes.get(theme)?.iter();
        Some(hymns.map(|(id, n)| ((*id).to_owned(), *n)).collect())
    };
    THEMES
        .into_iter()
        .filter_map(|(moment, title, theme)| {
            Some(MomentHymns {
                moment,
                title: title.into(),
                hymns: sung(theme)?,
            })
        })
        .collect()
}

fn lectionary(cycle: Cycle, title: &str, id: &str) -> LectionarySource {
    LectionarySource {
        cycle,
        title: title.into(),
        document: format!("perikopa/{id}"),
        series: None,
    }
}

pub fn profiles(catholic_hymnals: &[&str], themes: &Themes) -> Vec<Profile> {
    let owned = |ids: &[&str]| ids.iter().map(|id| (*id).to_owned()).collect::<Vec<_>>();
    let protestant = [FFPM, "fanampiny", "antema"];
    vec![
        Profile {
            id: FLM.into(),
            name: "Fiangonana Loterana Malagasy".into(),
            short: "FLM".into(),
            hymnals: owned(&protestant),
            lectionary: LectionarySource {
                series: Some(FLM_SERIES),
                ..lectionary(Cycle::Series, "Perikopa", FLM)
            },
            liturgy: Some(LiturgySource {
                document: "litorjia/flm".into(),
                pastor: "Pastora".into(),
                assembly: "Fiangonana".into(),
                all: "Pastora sy Fiangonana".into(),
                leader: "Mpitarika".into(),
            }),
            rites: Vec::new(),
            moments: protestant_moments(),
            themes: protestant_themes(),
        },
        Profile {
            id: FJKM.into(),
            name: "Fiangonan’i Jesoa Kristy eto Madagasikara".into(),
            short: "FJKM".into(),
            hymnals: owned(&protestant),
            lectionary: lectionary(Cycle::Dated, "Perikopa", FJKM),
            liturgy: Some(LiturgySource {
                document: "litorjia/fjkm".into(),
                pastor: "Mpitandrina".into(),
                assembly: "Fiangonana".into(),
                all: "Rehetra".into(),
                leader: "Mpitarika".into(),
            }),
            rites: vec![Rite {
                id: "fandevenana".into(),
                title: "Fandevenana".into(),
                document: "fandevenana/fjkm".into(),
                group: None,
            }],
            moments: protestant_moments(),
            themes: protestant_themes(),
        },
        Profile {
            id: KATOLIKA.into(),
            name: "Eglizy Katolika".into(),
            short: "Katolika".into(),
            hymnals: owned(catholic_hymnals),
            lectionary: lectionary(Cycle::Roman, "Vakiteny", KATOLIKA),
            liturgy: Some(LiturgySource {
                document: "litorjia/katolika".into(),
                pastor: "Pretra".into(),
                assembly: "Vahoaka".into(),
                all: "Pretra sy Vahoaka".into(),
                leader: "Mpamaky teny".into(),
            }),
            rites: Vec::new(),
            moments: catholic_moments(themes),
            themes: catholic_themes(themes),
        },
    ]
}
