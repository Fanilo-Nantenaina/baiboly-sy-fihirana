//! Lectures du jour, quelle que soit la façon dont une Église les fixe.

mod dated;
mod roman;
mod series;
mod shown;
mod year;

pub use dated::{DatedDay, DatedLectionary, merged};
pub use roman::{RomanDay, RomanLectionary};
pub use series::{Series, SeriesLectionary, Sunday};
pub use shown::ShownDay;
pub use year::{LectionaryYear, days as whole_year, years};

use crate::calendar::{Celebration, Date};
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Reading {
    pub reference: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub label: Option<String>,
    pub hymns: Vec<u32>,
    #[serde(default, skip_serializing_if = "Vec::is_empty")]
    pub hymn_ranges: Vec<[u32; 2]>,
}

/// Une lecture et sa place dans le culte : « Epistily », « Tononkira »…
#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct NamedReading {
    pub kind: String,
    #[serde(flatten)]
    pub reading: Reading,
    /// Livre que cette Baiboly ne contient pas.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub absent: bool,
    /// Lue seulement dans la série choisie.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub in_series: bool,
    /// Une seule est faite parmi celles de même nature qui le portent.
    #[serde(default, skip_serializing_if = "std::ops::Not::not")]
    pub alternative: bool,
}

impl NamedReading {
    /// On choisit entre cette lecture et celle qui la précède.
    fn joins(&self, before: &Self) -> bool {
        self.alternative && before.alternative && self.kind == before.kind
    }
}

/// Place d’une année liturgique dans son cycle : troisième série, année A.
#[derive(Serialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum CycleYear {
    Series(u8),
    Letter(char),
}

/// Couleur du jour, portée à l’autel et par le pasteur.
#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Colour {
    White,
    Green,
    Red,
    Violet,
    Black,
}

/// Ce que le livre attache au jour lui-même, quelle que soit la série.
#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct DayOffice {
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub colour: Option<Colour>,
    /// Prière dite avant les lectures.
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub prayer: Option<String>,
}

impl DayOffice {
    /// Ce qu’un jour ne dit pas, il le prend à celui dont il suit les lectures.
    fn or(&self, followed: &Self) -> Self {
        Self {
            colour: self.colour.or(followed.colour),
            prayer: self.prayer.clone().or_else(|| followed.prayer.clone()),
        }
    }
}

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct DayReadings {
    pub celebration: Celebration,
    pub theme: Option<String>,
    pub office: DayOffice,
    /// Dite quand elle seule distingue les lectures d’une année à l’autre.
    pub cycle: Option<CycleYear>,
    pub series: u8,
    pub readings: Vec<NamedReading>,
    pub notes: Vec<String>,
    /// Séries réunies lorsqu’elles ont les mêmes lectures ; vide si l’Église n’en a pas.
    pub groups: Vec<Vec<u8>>,
}

impl DayReadings {
    pub fn needs_series(&self) -> bool {
        self.groups.len() > 1
    }

    /// Les lectures sûres : sans série choisie, seulement celles qui n’en dépendent pas.
    pub fn known(&self, series_known: bool) -> impl Iterator<Item = &NamedReading> {
        let all = series_known || !self.needs_series();
        self.readings.iter().filter(move |r| all || !r.in_series)
    }

    /// Une ligne par texte lu ; plusieurs références quand l’une d’elles est à choisir.
    pub fn references(&self, series_known: bool) -> Vec<Vec<String>> {
        let known: Vec<_> = self.known(series_known).collect();
        let mut lines: Vec<Vec<String>> = Vec::new();
        for choices in known.chunk_by(|before, read| read.joins(before)) {
            let texts = choices.iter().map(|read| read.reading.reference.clone());
            let line = texts.collect();
            if !lines.contains(&line) {
                lines.push(line);
            }
        }
        lines
    }
}

#[derive(Serialize, Deserialize, Clone, Copy, Debug, PartialEq)]
pub struct SeriesSetting {
    pub liturgical_year: i32,
    pub series: u8,
}

impl SeriesSetting {
    /// Pour lire un jour sans série choisie : voir `DayReadings::known`.
    pub const ANY: Self = Self {
        liturgical_year: 0,
        series: 1,
    };
}

#[derive(Deserialize, Clone, Copy, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Direction {
    Forward,
    Backward,
}

impl Direction {
    /// Les huit jours à partir de `from` : l’un d’eux au moins est un dimanche.
    fn week(self, from: Date) -> impl Iterator<Item = Date> + Clone {
        (0..8).map(move |days| match self {
            Self::Forward => from.plus(days),
            Self::Backward => from.plus(-days),
        })
    }
}

pub trait Lectionary: Send {
    /// Le jour fêté le plus proche, `from` compris.
    fn nearest(&self, from: Date, direction: Direction, setting: SeriesSetting) -> DayReadings;

    /// Dernier jour connu, pour les lectures publiées au fil du temps.
    fn until(&self) -> Option<Date> {
        None
    }

    /// Années liturgiques à feuilleter à partir de celle en cours : par défaut, un cycle entier.
    fn years(&self, current: i32) -> Vec<i32> {
        (current..current + 3).collect()
    }

    /// Place d’une année dans le cycle ; absente si les lectures n’en suivent pas.
    fn cycle(&self, _liturgical_year: i32, _setting: Option<SeriesSetting>) -> Option<CycleYear> {
        None
    }

    /// Lectures auxquelles le livre associe des chants, avec le nom du jour.
    fn paired_with_hymns(&self) -> Vec<(&str, &Reading)> {
        Vec::new()
    }
}

/// Les jours fêtés à partir de `from`, l’un après l’autre.
pub fn upcoming(
    lectionary: &dyn Lectionary,
    from: Date,
    setting: SeriesSetting,
) -> impl Iterator<Item = DayReadings> {
    let mut from = from;
    std::iter::repeat_with(move || {
        let day = lectionary.nearest(from, Direction::Forward, setting);
        from = day.celebration.date.plus(1);
        day
    })
}
