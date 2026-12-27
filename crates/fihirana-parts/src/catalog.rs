use fihirana_core::model::{Book, Hymnal};
use serde::{Deserialize, Serialize};

/// Le premier morceau, sans lequel on ne sait rien des autres.
pub const BASE: &str = "base";
pub(crate) const DOCUMENT: &str = "catalog";

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
#[serde(rename_all = "snake_case")]
pub enum Holding {
    Document(String),
    Book(String),
    /// Chants d’un recueil, du premier au dernier numéro.
    Hymns(String, u32, u32),
    VerseLinks,
    HymnLinks(String),
}

/// Ce que chaque morceau contient, et ce qu’il faut savoir des textes avant de les avoir.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Catalog {
    pub books: Vec<Book>,
    /// Nombre de versets de chaque chapitre, livre par livre.
    pub sizes: Vec<Vec<u32>>,
    pub hymnals: Vec<Hymnal>,
    pub parts: Vec<(String, Vec<Holding>)>,
}

impl Catalog {
    pub(crate) fn part(&self, holds: impl Fn(&Holding) -> bool) -> Option<&str> {
        let mut parts = self.parts.iter();
        parts
            .find(|(_, holdings)| holdings.iter().any(&holds))
            .map(|(name, _)| name.as_str())
    }

    pub(crate) fn holdings(&self) -> impl Iterator<Item = (&str, &Holding)> {
        let parts = self.parts.iter();
        parts.flat_map(|(name, holdings)| holdings.iter().map(move |held| (name.as_str(), held)))
    }

    /// Tranches d’un recueil, dans l’ordre : morceau, premier et dernier numéro.
    pub(crate) fn slices(&self, id: &str) -> Vec<(&str, u32, u32)> {
        self.holdings()
            .filter_map(|(part, held)| match held {
                Holding::Hymns(hymnal, from, to) if hymnal == id => Some((part, *from, *to)),
                _ => None,
            })
            .collect()
    }
}
