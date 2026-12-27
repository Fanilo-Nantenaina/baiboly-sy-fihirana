/// Mots courants des livres : les recherches d’essai y trouvent quelque chose.
const WORDS: [&str; 40] = [
    "ny",
    "fitiavana",
    "Jesosy",
    "Andriamanitra",
    "Zanahary",
    "hazo fijaliana",
    "tsara indrindra",
    "ray aman-dreny",
    "mino an’i",
    "famonjena sy",
    "Fanahy Masina",
    "aleloia",
    "ary",
    "dia",
    "lanitra",
    "tany",
    "olona",
    "mpanompo",
    "fiadanana",
    "hazavana",
    "maraina",
    "hariva",
    "vavaka",
    "teny",
    "hira",
    "fahasoavana",
    "fanantenana",
    "fifaliana",
    "mpiandry",
    "ondry",
    "rano",
    "mofo",
    "tanàna",
    "lalana",
    "tendrombohitra",
    "masoandro",
    "kintana",
    "voninkazo",
    "ankizy",
    "mandrakizay",
];

/// Toujours la même suite : deux essais lisent le même contenu.
pub struct Words(u64);

impl Default for Words {
    fn default() -> Self {
        Self(0x9e37_79b9_7f4a_7c15)
    }
}

impl Words {
    fn next(&mut self) -> &'static str {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        WORDS[(self.0 % WORDS.len() as u64) as usize]
    }

    pub fn sentence(&mut self, count: usize) -> String {
        let words: Vec<&str> = (0..count).map(|_| self.next()).collect();
        let text = words.join(" ");
        let mut letters = text.chars();
        let first = letters.next().into_iter().flat_map(char::to_uppercase);
        format!("{}.", first.chain(letters).collect::<String>())
    }
}
