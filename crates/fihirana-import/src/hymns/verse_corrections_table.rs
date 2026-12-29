//! Vers faux d’un mot, rétablis d’après les autres copies du recueil.
//! Preuve exigée : le nombre de syllabes des autres strophes, la grammaire ou le verset cité.

use super::corrections_table::Place;
use crate::corrections::Correction;

const fn at(place: Place, from: &'static str, to: &'static str) -> Correction<Place> {
    Correction {
        at: place,
        from,
        to,
    }
}

const fn ffpm(number: u32, stanza: u32, from: &'static str, to: &'static str) -> Correction<Place> {
    at(("ffpm", number, stanza), from, to)
}

pub const VERSE_CORRECTIONS: &[Correction<Place>] = &[
    ffpm(21, 3, "derao ny Ray\nMpamorona", "derao\nNy Ray Mpamorona"),
    ffpm(35, 1, "taombaovao", "taom-baovao"),
    ffpm(57, 2, "derao Jesosy\nIlay", "derao\nJesosy Ilay"),
    ffpm(143, 1, "Azo re famonjena", "Azo re ny famonjena"),
    ffpm(183, 2, "ambarao aminay", "ambaraonao aminay"),
    ffpm(183, 4, "Hananay ny", "Hanananay ny"),
    ffpm(204, 2, "Mamy ny antranao", "Maminay ny antranao"),
    ffpm(221, 1, "Jeso Tompo", "Jesosy Tompo"),
    ffpm(224, 3, "ka miandry\nAnao", "ka miandry Anao"),
    ffpm(224, 3, "ilay afonao", "ilay\nAfonao"),
    ffpm(
        281,
        1,
        "hitarika\nanay",
        "hitarika anay,\nAry ny Fanahinao hamelona aina anay.",
    ),
    ffpm(283, 1, "Nofidinao", "Nofidianao"),
    ffpm(290, 1, "raisonao, Rainay", "raisonao, ry Rainay"),
    ffpm(309, 4, "Ny soa arý", "Ny soa be arý"),
    ffpm(311, 3, "reraka mandry", "reraka ka mandry"),
    ffpm(371, 2, "Izay nino", "Izay mino"),
    ffpm(386, 1, "Jesosy Tompo soa", "He, Jesosy Tompo soa"),
    ffpm(387, 4, "Jeso mandalo", "Jesosy mandalo"),
    ffpm(396, 2, "Koa tsy mankao", "Koa tsy misy mankao"),
    ffpm(398, 3, "fitondrantena", "fitondran-tena"),
    ffpm(457, 1, "Hianao ao an-tsaiko", "Hianao no ao an-tsaiko"),
    ffpm(464, 1, "Ry Tompo manan-kery", "Jeso Tompo manan-kery"),
    ffpm(493, 6, "Fa izy be indrafo", "Fa Izy no be indrafo"),
    ffpm(496, 3, "Fahoriambe ny erý", "Fahoriam-be erý"),
    ffpm(588, 2, "Mpanjaka,", "Manjakà"),
    ffpm(634, 4, "ny tenanay", "ny tenany"),
    ffpm(647, 2, "sy finoana", "sy ny finoana"),
    ffpm(651, 3, "Ady mafy", "Ady mafana"),
    ffpm(656, 1, "tsy mba mamoy", "tsy dia mba mamoy"),
    ffpm(667, 1, "Dia tsy mampianina", "Dia zava-poana,"),
    ffpm(669, 1, "Hahazo lakrona", "Hahazo ny lakrona"),
    ffpm(676, 5, "aminao\nIzay nanome", "aminao Izay nanome"),
    ffpm(676, 5, "fa \nmpandresy", "fa mpandresy"),
    ffpm(702, 1, "Tempolin’i Jehovah", "Tempolin-Jehovah"),
    ffpm(702, 2, "Ao amin’ny Jehovah", "Ao amin-Jehovah"),
    ffpm(702, 7, "Ho anatrehany\nTariho izahay,", "Eo anatrehany,"),
    ffpm(711, 3, "hivoana", "hivaona"),
    ffpm(730, 3, "Aoka mba hampodina", "Aoka koa mba hampodina"),
    ffpm(745, 1, "Ny fonay maniry", "Ny fonay mba maniry"),
    ffpm(753, 0, "Tiako hiaraka", "Tiako ny hiaraka"),
    ffpm(753, 0, "ahy. !", "ahy."),
    ffpm(756, 1, "Handray fiadiana", "Handray ny fiadiana"),
    ffpm(757, 4, "raisony ampinga", "raiso ny ampinga"),
    ffpm(769, 3, "Dia Teny", "Dia ny Teny"),
    ffpm(780, 1, "Anao, Jeso", "Anao, ry Jeso"),
    ffpm(794, 4, "Dia tianay", "Dia tia anay"),
    ffpm(798, 1, "izahay izany", "izahay noho izany"),
    // Trois vers de la strophe 3, recopiés ici.
    ffpm(
        803,
        4,
        "ny fo\nHe, zaza osa izahay,\nKa mba tantanonao,\nBe ny ratsy izay te-hitaona\nanay,",
        "ny fo,",
    ),
    ffpm(820, 2, "fahadiovanao", "hadiovanao"),
    at(("fanampiny", 4, 3), "Hahatonga anahy", "Hahatonga anay"),
    // « Andry rahona » le jour, « andry afo » la nuit : Eks. 13:21.
    at(("fanampiny", 12, 1), "andrianiko", "andri-rahoko"),
    at(("fanampiny", 12, 1), "Andriafô", "Andri-afo"),
    at(("fanampiny", 14, 2), "fikelazan", "fikelezan"),
    at(("fanampiny", 42, 4), "Hitanao ny", "Hianao no"),
    at(("fanampiny", 43, 1), "ondrikelinao", "ondrikeliko"),
    at(("fanampiny", 43, 3), "teninao", "tenanao"),
    at(
        ("fanampiny", 49, 1),
        "ny natao.",
        "ny natao.\n\nFiv : Tompo ô ! Vonjeo ’zahay",
    ),
    at(("fanampiny", 50, 2), "vonon'izao", "vonon'ianao"),
    // I Tim. 6:12 : « Miadia ny ady tsaran’ny finoana ».
    at(("fanampiny", 55, 3), "midia", "miadia"),
    // Lio. 24:7.
    at(("antema", 7, 1), "Zanakolona", "Zanak'olona"),
    at(("antema", 21, 1), "aman-data", "aman-daza"),
];
