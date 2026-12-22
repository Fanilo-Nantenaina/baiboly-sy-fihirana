//! Fautes de reconnaissance de caractères certaines ; les cas douteux restent tels quels.

use crate::corrections::Correction;

pub type Place = (&'static str, u32, u32);

const fn ffpm(number: u32, stanza: u32, from: &'static str, to: &'static str) -> Correction<Place> {
    Correction {
        at: ("ffpm", number, stanza),
        from,
        to,
    }
}

const fn other(at: Place, from: &'static str, to: &'static str) -> Correction<Place> {
    Correction { at, from, to }
}

pub const CORRECTIONS: &[Correction<Place>] = &[
    other(("antema", 4, 1), "fahamrinana", "fahamarinana"),
    other(("antema", 7, 1), "lzy", "Izy"),
    other(("antema", 10, 1), "tranom¬panjakana", "tranom-panjakana"),
    other(("antema", 10, 1), "any zona", "any Ziona"),
    other(("antema", 22, 1), "nyvoadinay", "ny voadinay"),
    other(("fanampiny", 20, 2), "tontonlo", "tontolo"),
    other(("fanampiny", 37, 1), "lzay", "Izay"),
    ffpm(4, 1, "Afatsy", "Afa-tsy"),
    ffpm(4, 3, "rastsy", "ratsy"),
    ffpm(5, 2, "raso", "raiso"),
    ffpm(20, 2, "avokao", "avokoa"),
    ffpm(30, 4, "Fianinan", "Fiainan"),
    ffpm(42, 6, "fahasoavano", "fahasoavanao"),
    ffpm(138, 2, "Tafantsagana", "Tafatsangana"),
    ffpm(157, 1, "Tsijonvy", "Tsinjovy"),
    ffpm(170, 2, "mikamabana", "mikambana"),
    ffpm(175, 3, "Mpanazva", "Mpanazava"),
    ffpm(185, 1, "tsar any", "tsara ny"),
    ffpm(241, 3, "mamantena", "manantena"),
    ffpm(242, 2, "Hanaoavanay", "Hanaovanay"),
    ffpm(249, 2, "miaky", "miaiky"),
    ffpm(282, 7, "raison y", "raiso ny"),
    ffpm(285, 4, "aoko", "aoka"),
    ffpm(287, 3, "N Tompo", "Ny Tompo"),
    ffpm(298, 3, "Aino", "Aina"),
    ffpm(312, 2, "Itoeranaoy", "Itoeranao"),
    ffpm(321, 4, "hovoavonjy", "ho voavonjy"),
    ffpm(323, 2, "iizahay", "izahay"),
    ffpm(358, 3, "fikasasny", "fikasany"),
    ffpm(359, 4, "zava-tsao", "zava-tsoa"),
    ffpm(380, 4, "hoanao", "ho anao"),
    ffpm(455, 3, "Amabara", "Ambara"),
    ffpm(461, 6, "Ananrany", "Anarany"),
    ffpm(468, 2, "trsaina", "tsaina"),
    ffpm(475, 4, "nanvotra", "nanavotra"),
    ffpm(496, 6, "fitivanao", "fitiavanao"),
    ffpm(526, 1, "nv fo", "ny fo"),
    ffpm(530, 1, "Loha.rano", "Loharano"),
    ffpm(530, 1, "Jehova;h ;", "Jehovah ;"),
    ffpm(530, 1, "fahasarnbarana", "fahasambarana"),
    ffpm(530, 2, "Arnim", "Amim"),
    ffpm(532, 3, "Htaonao", "Hataonao"),
    ffpm(562, 2, "fianinako", "fiainako"),
    ffpm(591, 2, "devoloy", "devoly"),
    ffpm(602, 2, "foano", "foana"),
    ffpm(655, 4, "mamnjy", "mamonjy"),
    ffpm(659, 3, "mainsty", "maintsy"),
    ffpm(672, 3, "hndray", "handray"),
    ffpm(680, 1, "Fianan", "Fiainan"),
    ffpm(685, 4, "tsatsatra", "tsasatra"),
    ffpm(736, 4, "heerinao", "herinao"),
    ffpm(744, 2, "mamofsy", "mamotsy"),
    ffpm(755, 2, "tontonlo", "tontolo"),
    ffpm(757, 4, "tontlo", "tontolo"),
    ffpm(801, 5, "Hiahona", "Hihaona"),
    ffpm(826, 2, "rnivimbina", "mivimbina"),
    // Relevé dans deux copies indépendantes du recueil.
    ffpm(49, 4, "asandratara", "asandratra"),
    ffpm(
        120,
        6,
        "Ny Ho resy sy ho faty.\n\n\nota sy ny heloka",
        "Ny ota sy ny heloka\nHo resy sy ho faty.",
    ),
    ffpm(188, 2, "Hanakalaza", "Hankalaza"),
    ffpm(205, 3, "mpakatò", "mpankatò"),
    ffpm(210, 4, "Iravonay ..sns.\n", ""),
    ffpm(263, 5, "Kraist’sy", "Kristy sy"),
    ffpm(
        275,
        4,
        "Raiso re, ..sns.\nHo voninahitrao.",
        "Raiso re, ho Anao,\nHo voninahitrao. :,:",
    ),
    ffpm(287, 5, "fandresana", "fandresena"),
    ffpm(358, 4, "nakatò", "nankatò"),
    ffpm(549, 2, "reraka ; :", "reraka ;"),
    ffpm(590, 4, "manakalaza", "mankalaza"),
    ffpm(642, 2, "miasy mafy", "miady mafy"),
    ffpm(646, 3, "tsaroakao", "tsaroako"),
    ffpm(649, 1, "\nA miomana", "\nKa miomana"),
    other(("antema", 8, 1), "samy tiony", "samy tiany"),
    other(("antema", 9, 1), "fiandriananan\n", "fiandrianana\n"),
    other(("antema", 12, 1), "Menatre", "Menatra"),
];
