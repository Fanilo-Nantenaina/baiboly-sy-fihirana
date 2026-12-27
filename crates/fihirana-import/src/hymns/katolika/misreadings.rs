//! Lettres mal reconnues ou interverties par le site, quand le mot voulu ne fait aucun doute.

use regex::Regex;
use std::sync::LazyLock;

/// Aucun mot malgache ne commence par « l » suivi d’une consonne : c’est un « I ».
static CAPITAL: LazyLock<Regex> =
    LazyLock::new(|| regex(r"\bl([bcdfghjkmnpqrstvz]|ana(?:o|reo)\b)"));
/// « zMpiventy » : le « z » est resté d’une balise.
static STRAY: LazyLock<Regex> = LazyLock::new(|| regex(r"\bz(\p{Lu}\p{Ll})"));

const WORDS: &[(&str, &str)] = &[
    ("Andriarnanitra", "Andriamanitra"),
    ("Andrriamanitra", "Andriamanitra"),
    ("Arnin", "Amin"),
    ("Fanhainy", "Fanahiny"),
    ("Ilamelona antsika", "Hamelona antsika"),
    ("Izym", "Izy,"),
    ("Miptahy", "Mitahy"),
    ("Misaotra anap", "Misaotra anao"),
    ("Mpanavotfra", "Mpanavotra"),
    ("Nydidin", "Ny didin"),
    ("Orneo", "Omeo"),
    ("Tomponn’y", "Tompon’ny"),
    ("aminn’y", "amin’ny"),
    ("anhita an", "nahita an"),
    ("ankanavalca", "ankanavaka"),
    ("arnan-dreninao", "aman-dreninao"),
    ("arninao", "aminao"),
    ("avotanny", "avotany"),
    ("azy ireol", "azy ireo"),
    ("esorna", "esorina"),
    ("firenen-drehetr,", "firenen-drehetra,"),
    ("handresymiaraka", "handresy miaraka"),
    ("hamasion", "hamasino"),
    ("hanaradi anao", "hanaraka anao"),
    ("hantahhanta", "hantahanta"),
    ("hartrany", "hatrany"),
    ("hivelornany", "hivelomany"),
    ("irreo", "ireo"),
    ("izahay,wosA", "izahay,"),
    ("kalo te0", "kalo teo"),
    ("manamm-petra", "manam-petra"),
    ("marnpandresy", "mampandresy"),
    ("mendnka", "mendrika"),
    ("mpanompnao", "mpanomponao"),
    ("narnanay", "namanay"),
    ("ny olna", "ny olona"),
    ("nyfahasoavanao", "ny fahasoavanao"),
    ("nyfañahinarô", "ny fañahinarô"),
    ("nyomeo", "omeo"),
    ("nytsy", "ny tsy"),
    ("olomblona", "olombelona"),
    ("rehehtra", "rehetra"),
    ("rempis de ta glore", "remplis de ta gloire"),
    ("rnatoky", "matoky"),
    ("satri avatolampy", "satria vatolampy"),
    ("srom-piderana", "sorom-piderana"),
    ("sy odnry", "sy ondry"),
    ("tamintny", "tamin’ny"),
    ("tenn’ny", "tenin’ny"),
    ("toernay", "toerany"),
    ("mponina rhetra", "mponina rehetra"),
    ("voavonnjin", "voavonjin"),
    ("vonnanihtra", "voninahitra"),
    ("yritra", "ritra"),
];

fn regex(pattern: &str) -> Regex {
    Regex::new(pattern).expect("regex valide")
}

pub fn corrected(text: &str) -> String {
    let text = CAPITAL.replace_all(text, "I$1");
    let text = STRAY.replace_all(&text, "$1");
    WORDS
        .iter()
        .fold(text.into_owned(), |text, (wrong, right)| {
            text.replace(wrong, right)
        })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_capital_i_read_as_l_is_restored() {
        assert_eq!(corrected("lzao, lsaory lzy"), "Izao, Isaory Izy");
        assert_eq!(corrected("lanareo, lalanareo"), "Ianareo, lalanareo");
        assert_eq!(corrected("lanitra sy lavaka"), "lanitra sy lavaka");
    }

    #[test]
    fn a_letter_left_by_a_tag_is_dropped() {
        assert_eq!(corrected("zRy Maria ô"), "Ry Maria ô");
        assert_eq!(corrected("’zay mino"), "’zay mino");
    }

    #[test]
    fn a_misread_word_is_corrected() {
        assert_eq!(corrected("afaka rnatoky"), "afaka matoky");
    }
}
