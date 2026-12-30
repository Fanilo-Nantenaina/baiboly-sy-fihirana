//! Ce que les lectionnaires catholiques comptent autrement que la Baiboly de 1865.

use super::location::{Place, Span};
use std::ops::RangeInclusive;

/// Psaumes dont le titre compte pour un ou deux versets en hébreu, et pour aucun ici.
const TITLED: [u32; 59] = [
    3, 4, 5, 6, 7, 8, 9, 12, 13, 18, 19, 20, 21, 22, 30, 31, 34, 36, 38, 39, 40, 41, 42, 44, 45,
    46, 47, 48, 49, 53, 55, 56, 57, 58, 59, 61, 62, 63, 64, 65, 67, 68, 69, 70, 75, 76, 77, 80, 81,
    83, 84, 85, 88, 89, 92, 102, 108, 140, 142,
];
const LONG_TITLED: [u32; 4] = [51, 52, 54, 60];

/// Cantique des trois jeunes gens, que cette Baiboly n’a pas.
const SONG_OF_THE_THREE: RangeInclusive<Place> = (3, 24)..=(3, 90);
/// Suzanne, Bel et le dragon.
const DANIEL_ENDS: u32 = 12;

pub fn deuterocanonical(book: &str, spans: &[Span]) -> bool {
    let sung =
        |(from, to): &Span| from <= SONG_OF_THE_THREE.end() && SONG_OF_THE_THREE.start() <= to;
    let after = |(_, to): &Span| to.0 > DANIEL_ENDS;
    book == "DAN" && spans.iter().any(|span| sung(span) || after(span))
}

pub fn untitled((psalm, verse): Place) -> Place {
    let title = if LONG_TITLED.contains(&psalm) {
        2
    } else {
        u32::from(TITLED.contains(&psalm))
    };
    (psalm, verse.saturating_sub(title).max(1))
}
