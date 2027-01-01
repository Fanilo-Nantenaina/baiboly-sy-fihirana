//! Fautes de la source relevées en la comparant mot à mot à l’édition imprimée de 1889, dans leur ordre d’application.

mod misread_words_1;
mod misread_words_2;
mod misread_words_3;
mod missing_words_1;
mod missing_words_2;
mod sentence_marks_1;
mod sentence_marks_2;
mod sentence_marks_3;
mod sentence_marks_4;
mod word_breaks;

use super::corrections_table::Place;
use crate::corrections::Correction;

pub const TABLES: [&[Correction<Place>]; 10] = [
    sentence_marks_1::SENTENCE_MARKS_1,
    sentence_marks_2::SENTENCE_MARKS_2,
    sentence_marks_3::SENTENCE_MARKS_3,
    sentence_marks_4::SENTENCE_MARKS_4,
    missing_words_1::MISSING_WORDS_1,
    missing_words_2::MISSING_WORDS_2,
    misread_words_1::MISREAD_WORDS_1,
    misread_words_2::MISREAD_WORDS_2,
    misread_words_3::MISREAD_WORDS_3,
    word_breaks::WORD_BREAKS,
];
