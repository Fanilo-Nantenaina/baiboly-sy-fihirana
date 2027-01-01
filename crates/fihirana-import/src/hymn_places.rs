//! Ce que l’on chante à chaque place du culte quand ni le livre ni le perikopa ne le disent.

use crate::churches::{FFPM, Themes};
use crate::report::Report;
use fihirana_core::echoes::HymnId;
use fihirana_core::liturgy::Service;
use fihirana_core::themes::{HymnTheme, SEASON, WORD};

type Ranges = &'static [[u32; 2]];

/// Sections du FFPM, sous le titre que le livre leur donne.
const FFPM_THEMES: [(&str, &str, Ranges); 32] = [
    ("praise", "Fiderana sy fisaorana", &[[1, 20], [164, 173]]),
    ("grace", "Fahasoavana sy fanavotana", &[[27, 36]]),
    ("passion", "Fijaliana sy fahafatesan’i Kristy", &[[88, 122]]),
    ("resurrection", "Fitsanganan’i Kristy", &[[123, 146]]),
    ("spirit", "Ny Fanahy Masina", &[[174, 189]]),
    ("trinity", "Ny Telo Izay Iray", &[[138, 139], [190, 204]]),
    ("scripture", "Ny Soratra Masina", &[[205, 216]]),
    ("gathering", "Fanombohana sy fiantsoana", &[[217, 244]]),
    ("baptism", "Ny Batisa", &[[245, 252]]),
    ("supper", "Ny Fanasan’ny Tompo", &[[253, 266]]),
    ("fellowship", "Firaisan’ny mino", &[[267, 272]]),
    ("offering", "Fanateram-bokatra", &[[273, 279]]),
    ("ordination", "Fanokanana mpiasam-piangonana", &[[280, 288]]),
    ("confirmation", "Fandraisana ho mpandray", &[[289, 298]]),
    ("church", "Fitokanana trano fiangonana", &[[320, 325]]),
    ("parting", "Firavana", &[[328, 349]]),
    ("gospel", "Antson’ny Filazantsara", &[[350, 399]]),
    ("repentance", "Fibebahana", &[[400, 421]]),
    ("forgiveness", "Famelan-keloka sy famonjena", &[[422, 426]]),
    ("surrender", "Fanoloran-tena sy fankatoavana", &[[427, 450]]),
    ("faith", "Finoana", &[[490, 514]]),
    ("hope", "Fanantenana", &[[515, 528]]),
    ("comfort", "Fampaherezana", &[[550, 581]]),
    ("lament", "Fitarainana amin’ny Mpamonjy", &[[582, 599]]),
    (
        "blessing",
        "Fangataham-pitahiana sy fiarovana",
        &[[600, 630]],
    ),
    ("watch", "Fanomanana sy fampieritreretana", &[[631, 634]]),
    ("combat", "Ady masina sy fandresena", &[[635, 655]]),
    ("death", "Fahafatesana sy fitsanganana", &[[656, 665]]),
    (
        "heaven",
        "Ny lanitra sy ny fiainana mandrakizay",
        &[[666, 702]],
    ),
    ("wedding", "Fampakaram-bady", &[[703, 710]]),
    ("home", "Fanokanana trano", &[[711, 712]]),
    ("homeland", "Ho an’ny tanindrazana", &[[734, 741]]),
];

/// Thèmes du site des chants catholiques qui nomment une place de la messe.
const CATHOLIC_THEMES: [(&str, &str); 6] = [
    ("entrance", "Fidirana"),
    ("offertory", "Fanolorana"),
    ("communion", "Komonio"),
    ("thanksgiving", "Fisaorana"),
    ("sending", "Fanirahana"),
    ("mary", "Masina Maria"),
];

/// Titre de la partie et thèmes de sa place chantée, dans l’ordre du culte.
type Places = &'static [(&'static str, &'static [&'static str])];

/// Firavana, puis les chants 600 à 702 que l’on prend aussi pour se quitter.
const LAST: &[&str] = &["parting", "blessing", "heaven", "combat", "watch", SEASON];

const FLM: Places = &[
    ("2. HIRA", &["gathering", SEASON, "praise", "trinity"]),
    ("7. HIRA", &[WORD, SEASON, "scripture"]),
    (
        "10. HIRA MIALOHA NY TORITENY",
        &[WORD, SEASON, "scripture", "spirit"],
    ),
    (
        "12. HIRA MANARAKA NY TORITENY",
        &[WORD, SEASON, "gospel", "surrender", "faith"],
    ),
    (
        "14. FILAZAN-DRAHARAHA SY FANDATSAHAN-DRAKITRA",
        &["offering", "surrender", "praise"],
    ),
    (
        "15. FANDRAISANA NY FANASAN’NY TOMPO",
        &["supper", "fellowship"],
    ),
    (
        "TENY FANENDRENA NY FANASAN’NY TOMPO",
        &["supper", "passion"],
    ),
    (
        "16. HIRA FISAORANA NOHO NY FANDRAISANA",
        &["praise", "supper", "grace"],
    ),
    ("19. HIRA FARANY", LAST),
    ("22. HIRA FARANY", LAST),
];

const FJKM: Places = &[
    (
        "2. Fisaorana sy Fiderana an’Andriamanitra",
        &["praise", SEASON, "gathering", "trinity"],
    ),
    (
        "3. Fanambarana ny sitrapon’Andriamanitra",
        &["surrender", "praise"],
    ),
    ("4. Fiaiken-keloka", &["repentance", "lament"]),
    (
        "5. Famelan-keloka atolotr’Andriamanitra",
        &["forgiveness", "grace"],
    ),
    (
        "6. Fanambarana ny Finoan’ny Fiangonana",
        &["faith", "trinity"],
    ),
    ("7. Asan’ny Fiangonana", &["offering", "surrender"]),
    ("8. Tenin’Andriamanitra", &["scripture", "spirit"]),
    ("8. Tenin’Andriamanitra", &[WORD, SEASON, "gospel"]),
    ("12. Famaranana", LAST),
    ("12. Famaranana", &["praise", "parting"]),
];

const FANDEVENANA: Places = &[
    ("Hira", &["heaven", "death", "comfort"]),
    ("Hira", &["comfort", "heaven", "hope"]),
    ("Hira", &["resurrection", "heaven", "hope"]),
    ("Hira", &["resurrection", "death", "heaven"]),
];

const LAMESA: Places = &[
    ("1. FANOMBOHANA", &["entrance", SEASON]),
    ("9. EOKARISTIA", &["offertory"]),
    ("22. KOMONIO", &["communion", "thanksgiving"]),
    ("24. FAMARANANA", &["sending", "mary", SEASON]),
    ("1. FANOMBOHANA", &["entrance", SEASON]),
    ("9. EOKARISTIA", &["offertory"]),
    ("23. KOMONIO", &["communion", "thanksgiving"]),
    ("25. FAMARANANA", &["sending", "mary", SEASON]),
];

const PLACES: [(&str, Places); 4] = [
    ("litorjia/flm", FLM),
    ("litorjia/fjkm", FJKM),
    ("fandevenana/fjkm", FANDEVENANA),
    ("litorjia/katolika", LAMESA),
];

pub fn protestant_themes() -> Vec<HymnTheme> {
    let numbered = |ranges: Ranges| -> Vec<HymnId> {
        let numbers = ranges.iter().flat_map(|[first, last]| *first..=*last);
        numbers.map(|n| (FFPM.to_owned(), n)).collect()
    };
    FFPM_THEMES
        .into_iter()
        .map(|(id, title, ranges)| HymnTheme {
            id: id.into(),
            title: title.into(),
            hymns: numbered(ranges),
        })
        .collect()
}

pub fn catholic_themes(themes: &Themes) -> Vec<HymnTheme> {
    CATHOLIC_THEMES
        .into_iter()
        .map(|(id, title)| HymnTheme {
            id: id.into(),
            title: title.into(),
            hymns: themes.get(title).map_or_else(Vec::new, |hymns| {
                hymns.iter().map(|(id, n)| ((*id).to_owned(), *n)).collect()
            }),
        })
        .collect()
}

/// Ce que l’on chante dans une cérémonie, sous le titre où le livre la range.
const RITES: [(&str, &[&str]); 8] = [
    ("Batisa", &["baptism", "grace", "praise"]),
    ("Konfirmasiona", &["confirmation", "surrender", "spirit"]),
    ("Fandraisana olona", &["fellowship", "repentance", "grace"]),
    ("Fanambadiana", &["wedding", "blessing", "praise"]),
    ("Fanokanana mpiasa", &["ordination", "surrender", "spirit"]),
    ("Fahoriana sy fandevenana", &["death", "comfort", "heaven"]),
    (
        "Fanokanana trano sy fananana",
        &["church", "home", "blessing", "praise"],
    ),
    (
        "Fotoam-pivavahana hafa",
        &["gathering", SEASON, "praise", "repentance", "homeland"],
    ),
];

pub fn assign_rite(group: &str, service: &mut Service, report: &mut Report) {
    let slots = service.sections.iter_mut().flat_map(|s| &mut s.slots);
    let sung: Vec<_> = slots.filter(|slot| slot.readings.is_empty()).collect();
    if sung.is_empty() {
        return;
    }
    let Some((_, themes)) = RITES.iter().find(|(title, _)| *title == group) else {
        report.fault("Ritoaly : groupe sans thème", group, &service.title);
        return;
    };
    for slot in sung {
        slot.themes = themes.iter().map(|&theme| theme.into()).collect();
    }
}

/// Donne ses thèmes à chaque place chantée d’une cérémonie.
pub fn assign(document: &str, services: &mut [Service], report: &mut Report) {
    let known = PLACES.iter().find(|(id, _)| *id == document);
    let mut places = known.map_or(&[][..], |(_, places)| places).iter();
    for section in services
        .iter_mut()
        .flat_map(|service| &mut service.sections)
    {
        for slot in section.slots.iter_mut().filter(|s| s.readings.is_empty()) {
            match places.next().filter(|(title, _)| *title == section.title) {
                Some((_, themes)) => slot.themes = themes.iter().map(|&t| t.into()).collect(),
                None => report.fault(
                    "Litorjia : place chantée sans thème",
                    document,
                    &section.title,
                ),
            }
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;
    use crate::litorjia::parse;

    #[test]
    fn every_place_names_themes_that_exist() {
        let ids: Vec<String> = protestant_themes().into_iter().map(|t| t.id).collect();
        let known = |theme: &str| {
            [WORD, SEASON].contains(&theme)
                || ids.iter().any(|id| id == theme)
                || CATHOLIC_THEMES.iter().any(|(id, _)| *id == theme)
        };
        let places = PLACES.iter().flat_map(|(_, places)| places.iter());
        let named = places.chain(&RITES).flat_map(|(_, themes)| themes.iter());
        assert!(named.into_iter().all(|theme| known(theme)));
    }

    #[test]
    fn the_last_hymn_is_chosen_among_those_of_parting() {
        let mut report = Report::default();
        let mut services = parse(
            "=== MARAINA\n== 2. HIRA\n@ hira\n== 9. HAFA\n@ hira\n",
            &mut report,
        );
        assign("litorjia/flm", &mut services, &mut report);
        let themes = |section: usize| &services[0].sections[section].slots[0].themes;
        assert_eq!(themes(0)[0], "gathering");
        assert!(themes(1).is_empty());
        assert_eq!(report.fault_count(), 1);
        let themes = protestant_themes();
        let parting = themes.iter().find(|theme| theme.id == "parting");
        assert_eq!(parting.unwrap().hymns.len(), 22);
    }
}
