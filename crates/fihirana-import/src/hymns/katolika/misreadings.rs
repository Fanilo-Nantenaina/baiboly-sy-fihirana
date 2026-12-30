//! Lettres mal reconnues ou interverties par le site, quand le mot voulu ne fait aucun doute.

use regex::Regex;
use std::sync::LazyLock;

/// Aucun mot malgache ne commence par « l » suivi d’une consonne : c’est un « I ».
static CAPITAL: LazyLock<Regex> =
    LazyLock::new(|| regex(r"\bl([bcdfghjkmnpqrstvz]|ana(?:o|reo)\b)"));
/// « zMpiventy » : le « z » est resté d’une balise.
static STRAY: LazyLock<Regex> = LazyLock::new(|| regex(r"\bz(\p{Lu}\p{Ll})"));

/// Le mot lu, le mot voulu, et combien de fois le site s’y trompe.
const WORDS: &[(&str, &str, usize)] = &[
    ("Andriarnanitra", "Andriamanitra", 1),
    ("Andrriamanitra", "Andriamanitra", 1),
    ("Arnin", "Amin", 1),
    ("Fanhainy", "Fanahiny", 1),
    ("Ilamelona antsika", "Hamelona antsika", 1),
    ("Izym", "Izy,", 1),
    ("Miptahy", "Mitahy", 1),
    ("Misaotra anap", "Misaotra anao", 1),
    ("Mpanavotfra", "Mpanavotra", 1),
    ("Nydidin", "Ny didin", 1),
    ("Orneo", "Omeo", 1),
    ("Tomponn'y", "Tompon'ny", 1),
    ("aminn'y", "amin'ny", 2),
    ("tenn'ny", "tenin'ny", 1),
    ("anhita an", "nahita an", 1),
    ("ankanavalca", "ankanavaka", 1),
    ("arnan-dreninao", "aman-dreninao", 1),
    ("arninao", "aminao", 1),
    ("avotanny", "avotany", 1),
    ("azy ireol", "azy ireo", 1),
    ("esorna", "esorina", 1),
    ("firenen-drehetr,", "firenen-drehetra,", 1),
    ("handresymiaraka", "handresy miaraka", 1),
    ("hamasion", "hamasino", 1),
    ("hanaradi anao", "hanaraka anao", 1),
    ("hantahhanta", "hantahanta", 1),
    ("hartrany", "hatrany", 1),
    ("hivelornany", "hivelomany", 1),
    ("irreo", "ireo", 1),
    ("izahay,wosA", "izahay,", 1),
    ("kalo te0", "kalo teo", 1),
    ("manamm-petra", "manam-petra", 1),
    ("marnpandresy", "mampandresy", 1),
    ("mendnka", "mendrika", 1),
    ("mpanompnao", "mpanomponao", 1),
    ("narnanay", "namanay", 1),
    ("ny olna", "ny olona", 1),
    ("nyfahasoavanao", "ny fahasoavanao", 1),
    ("nyfañahinarô", "ny fañahinarô", 1),
    ("nyomeo", "omeo", 1),
    ("nytsy", "ny tsy", 1),
    ("olomblona", "olombelona", 1),
    ("rehehtra", "rehetra", 1),
    ("rempis de ta glore", "remplis de ta gloire", 1),
    ("rnatoky", "matoky", 1),
    ("satri avatolampy", "satria vatolampy", 1),
    ("srom-piderana", "sorom-piderana", 1),
    ("sy odnry", "sy ondry", 1),
    ("tamintny", "tamin’ny", 1),
    ("toernay", "toerany", 1),
    ("mponina rhetra", "mponina rehetra", 1),
    ("voavonnjin", "voavonjin", 1),
    ("vonnanihtra", "voninahitra", 1),
    ("yritra", "ritra", 1),
];

fn regex(pattern: &str) -> Regex {
    Regex::new(pattern).expect("regex valide")
}

/// Ce que chaque ligne de la table a corrigé.
pub struct Tally([usize; WORDS.len()]);

impl Default for Tally {
    fn default() -> Self {
        Self([0; WORDS.len()])
    }
}

impl Tally {
    /// Une correction devenue inutile, ou qui touche un mot de plus.
    pub fn surprises(&self) -> impl Iterator<Item = String> {
        let entries = WORDS.iter().zip(self.0);
        let surprising = entries.filter(|((.., expected), found)| expected != found);
        surprising.map(|((wrong, _, expected), found)| {
            format!("« {wrong} » : {found} fois au lieu de {expected}")
        })
    }
}

pub fn corrected(text: &str, tally: &mut Tally) -> String {
    let text = CAPITAL.replace_all(text, "I$1");
    let mut text = STRAY.replace_all(&text, "$1").into_owned();
    for ((wrong, right, _), found) in WORDS.iter().zip(&mut tally.0) {
        let times = text.matches(wrong).count();
        if times > 0 {
            *found += times;
            text = text.replace(wrong, right);
        }
    }
    text
}

#[cfg(test)]
mod tests {
    use super::*;

    fn corrected(text: &str) -> String {
        super::corrected(text, &mut Tally::default())
    }

    #[test]
    fn a_word_corrected_more_often_than_expected_is_told() {
        let mut tally = Tally::default();
        assert_eq!(tally.surprises().count(), WORDS.len());
        super::corrected("afaka rnatoky, rnatoky", &mut tally);
        let told: Vec<String> = tally.surprises().collect();
        assert!(told.contains(&"« rnatoky » : 2 fois au lieu de 1".to_owned()));
    }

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
