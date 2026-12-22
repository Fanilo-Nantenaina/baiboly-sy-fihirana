pub struct BookMeta {
    pub mybible: u32,
    pub osis: &'static str,
    pub name: &'static str,
    pub abbrev: &'static str,
    pub aliases: &'static [&'static str],
}

macro_rules! b {
    ($n:expr, $o:expr, $name:expr, $ab:expr $(, $al:expr)*) => {
        BookMeta { mybible: $n, osis: $o, name: $name, abbrev: $ab, aliases: &[$($al),*] }
    };
}

pub const BOOKS: [BookMeta; 66] = [
    b!(10, "GEN", "Genesisy", "Gen"),
    b!(20, "EXO", "Eksodosy", "Eks"),
    b!(30, "LEV", "Levitikosy", "Lev"),
    b!(40, "NUM", "Nomery", "Nom"),
    b!(50, "DEU", "Deoteronomia", "Deo"),
    b!(60, "JOS", "Josoa", "Jos"),
    b!(70, "JDG", "Mpitsara", "Mpts", "Mpitsara"),
    b!(80, "RUT", "Rota", "Rot"),
    b!(90, "1SA", "I Samoela", "I Sam"),
    b!(100, "2SA", "II Samoela", "II Sam"),
    b!(110, "1KI", "I Mpanjaka", "I Mpan", "1 Mp"),
    b!(120, "2KI", "II Mpanjaka", "II Mpan", "2 Mp"),
    b!(130, "1CH", "I Tantara", "I Tan"),
    b!(140, "2CH", "II Tantara", "II Tan"),
    b!(150, "EZR", "Ezra", "Ezra"),
    b!(160, "NEH", "Nehemia", "Neh"),
    b!(190, "EST", "Estera", "Est"),
    b!(220, "JOB", "Joba", "Joba"),
    b!(230, "PSA", "Salamo", "Sal", "Slm"),
    b!(240, "PRO", "Ohabolana", "Oha"),
    b!(250, "ECC", "Mpitoriteny", "Mpit"),
    b!(260, "SNG", "Tonon-kiran’i Solomona", "Ton", "Tonon-kira"),
    b!(290, "ISA", "Isaia", "Isa", "Iza"),
    b!(300, "JER", "Jeremia", "Jer", "Jery"),
    b!(310, "LAM", "Fitomaniana", "Fit"),
    b!(330, "EZK", "Ezekiela", "Ezek", "Eze"),
    b!(340, "DAN", "Daniela", "Dan"),
    b!(350, "HOS", "Hosea", "Hos"),
    b!(360, "JOL", "Joela", "Joe"),
    b!(370, "AMO", "Amosa", "Amo"),
    b!(380, "OBA", "Obadia", "Oba"),
    b!(390, "JON", "Jona", "Jon"),
    b!(400, "MIC", "Mika", "Mik"),
    b!(410, "NAM", "Nahoma", "Nah"),
    b!(420, "HAB", "Habakoka", "Hab"),
    b!(430, "ZEP", "Zefania", "Zef"),
    b!(440, "HAG", "Hagay", "Hag"),
    b!(450, "ZEC", "Zakaria", "Zak"),
    b!(460, "MAL", "Malakia", "Mal"),
    b!(470, "MAT", "Matio", "Mat"),
    b!(480, "MRK", "Marka", "Mar", "Mrk"),
    b!(490, "LUK", "Lioka", "Lio"),
    b!(500, "JHN", "Jaona", "Jao", "Joany", "Joa"),
    b!(510, "ACT", "Asan’ny Apostoly", "Asa"),
    b!(520, "ROM", "Romana", "Rom"),
    b!(530, "1CO", "I Korintiana", "I Kor"),
    b!(540, "2CO", "II Korintiana", "II Kor"),
    b!(550, "GAL", "Galatiana", "Gal"),
    b!(560, "EPH", "Efesiana", "Efe", "Efeziana"),
    b!(570, "PHP", "Filipiana", "Fil"),
    b!(580, "COL", "Kolosiana", "Kol"),
    b!(590, "1TH", "I Tesaloniana", "I Tes", "1 Tesalonisiana"),
    b!(600, "2TH", "II Tesaloniana", "II Tes", "2 Tesalonisiana"),
    b!(610, "1TI", "I Timoty", "I Tim", "1 Timote"),
    b!(620, "2TI", "II Timoty", "II Tim", "2 Timote"),
    b!(630, "TIT", "Titosy", "Tit", "Tito"),
    b!(640, "PHM", "Filemona", "Flm"),
    b!(650, "HEB", "Hebreo", "Heb"),
    b!(660, "JAS", "Jakoba", "Jak"),
    b!(670, "1PE", "I Petera", "I Pet", "1 Piera"),
    b!(680, "2PE", "II Petera", "II Pet", "2 Piera"),
    b!(690, "1JN", "I Jaona", "I Jao", "1 Joany"),
    b!(700, "2JN", "II Jaona", "II Jao", "2 Joany"),
    b!(710, "3JN", "III Jaona", "III Jao", "3 Joany"),
    b!(720, "JUD", "Joda", "Jod"),
    b!(730, "REV", "Apokalypsy", "Apo", "Apokalipsa"),
];

pub fn by_mybible(n: u32) -> Option<&'static BookMeta> {
    BOOKS.iter().find(|b| b.mybible == n)
}

pub fn title(meta: &BookMeta) -> String {
    let paoly = |n: &str, to: &str| match n {
        "" => format!("Epistily nosoratan’i Paoly ho an’{to}"),
        n => format!("Epistily {n} nosoratan’i Paoly ho an’{to}"),
    };
    let by = |n: &str, who: &str| match n {
        "" => format!("Epistily nosoratan’i {who}"),
        n => format!("Epistily {n} nosoratan’i {who}"),
    };
    match meta.osis {
        "MAT" => "Filazantsara nosoratan’i Matio".into(),
        "MRK" => "Filazantsara nosoratan’i Marka".into(),
        "LUK" => "Filazantsara nosoratan’i Lioka".into(),
        "JHN" => "Filazantsara nosoratan’i Jaona".into(),
        "ROM" => paoly("", "ny Romana"),
        "1CO" => paoly("voalohany", "ny Korintiana"),
        "2CO" => paoly("faharoa", "ny Korintiana"),
        "GAL" => paoly("", "ny Galatiana"),
        "EPH" => paoly("", "ny Efesiana"),
        "PHP" => paoly("", "ny Filipiana"),
        "COL" => paoly("", "ny Kolosiana"),
        "1TH" => paoly("voalohany", "ny Tesaloniana"),
        "2TH" => paoly("faharoa", "ny Tesaloniana"),
        "1TI" => paoly("voalohany", "i Timoty"),
        "2TI" => paoly("faharoa", "i Timoty"),
        "TIT" => paoly("", "i Titosy"),
        "PHM" => paoly("", "i Filemona"),
        "HEB" => "Epistily ho an’ny Hebreo".into(),
        "JAS" => by("", "Jakoba"),
        "1PE" => by("voalohany", "Petera"),
        "2PE" => by("faharoa", "Petera"),
        "1JN" => by("voalohany", "Jaona"),
        "2JN" => by("faharoa", "Jaona"),
        "3JN" => by("fahatelo", "Jaona"),
        "JUD" => by("", "Joda"),
        _ => meta.name.into(),
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn epistle_titles_follow_current_usage() {
        let t = |o: &str| title(BOOKS.iter().find(|b| b.osis == o).unwrap());
        assert_eq!(
            t("1CO"),
            "Epistily voalohany nosoratan’i Paoly ho an’ny Korintiana"
        );
        assert_eq!(t("TIT"), "Epistily nosoratan’i Paoly ho an’i Titosy");
        assert_eq!(t("3JN"), "Epistily fahatelo nosoratan’i Jaona");
        assert_eq!(t("GEN"), "Genesisy");
    }
}
