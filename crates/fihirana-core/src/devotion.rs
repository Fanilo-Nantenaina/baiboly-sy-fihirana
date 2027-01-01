//! Méditation que l’Église publie chaque jour : « Mofon’aina ». Elle se lit sur son site ; l’app retient ce
//! qu’elle fait lire et chanter.

use crate::calendar::Date;
use crate::shelf::Entry;
use serde::Serialize;

#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct Devotion {
    pub date: Date,
    pub title: String,
    /// Adresse de la page où la lire.
    pub page: String,
    /// Le psaume, le passage médité, puis les chants.
    pub links: Vec<Entry>,
}
