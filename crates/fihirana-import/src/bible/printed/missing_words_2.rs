//! Mots sautés ou recopiés deux fois dans la source, rétablis d’après l’édition imprimée de 1889.

use crate::bible::corrections_table::{Place, fix};
use crate::corrections::Correction;

pub const MISSING_WORDS_2: &[Correction<Place>] = &[
    fix(
        ("ISA", 43, 17),
        "ny lehilahy miara-mandry",
        "ny lehilahy mahery - miara-mandry",
    ),
    fix(
        ("ISA", 51, 12),
        "zanak'olona hatao",
        "zanak'olona izay hatao",
    ),
    fix(("ISA", 56, 10), "ka torimaso", "ka tia torimaso"),
    fix(
        ("JER", 1, 15),
        "hantsoiko firenena",
        "hantsoiko ny firenena",
    ),
    fix(("JER", 7, 28), "mihaino feon'i", "mihaino ny feon'i"),
    fix(
        ("JER", 17, 24),
        "amin'ny andro Sabata, ka",
        "amin'ny andro Sabata, fa manamasina ny andro Sabata, ka",
    ),
    fix(("JER", 21, 2), "ho anay; miady", "ho anay; fa miady"),
    fix(
        ("EZK", 7, 18),
        "koa izy, ka ho menatra ny tava rehetra",
        "koa izy, ka hanafotra azy ny horohoro, dia ho menatra ny tava rehetra, ary hibory ny lohan'izy rehetra",
    ),
    fix(("EZK", 7, 27), "dia fantany", "dia ho fantany"),
    fix(
        ("EZK", 16, 33),
        "hanatonan'ny ny manodidina",
        "hanatonan'ny manodidina",
    ),
    fix(("EZK", 28, 25), "any aminy taniny", "any amin'ny taniny"),
    fix(
        ("EZK", 39, 9),
        "dia ny ampinga lehibe",
        "dia ny ampinga kely sy ny ampinga lehibe",
    ),
    fix(("EZK", 41, 12), "dia dia fito", "dia fito"),
    fix(
        ("EZK", 48, 17),
        "ny avaratra dia ho dimam-polo amby roan-jato, ary",
        "ny avaratra dia ho dimam-polo amby roan-jato, ary ny eo amin'ny atsimo dia ho dimam-polo amby roan-jato, ary",
    ),
    fix(
        ("DAN", 3, 15),
        "ny samboka sy ny valiha sy ny symponia sy ny Sobaba sy ny lokanga ary",
        "ny sobaba sy ny lokanga sy ny samboka sy ny valiha sy ny symponia ary",
    ),
    fix(
        ("DAN", 9, 3),
        "fifadian-kanina ny lamba",
        "fifadian-kanina sy ny lamba",
    ),
    fix(
        ("HOS", 10, 5),
        "mitomany azy,",
        "mitomany azy, Ary ny mpisorony mangovitra noho ny aminy, Dia noho ny amin'ny voninahiny, fa lasan-ko babo izany.",
    ),
    fix(("ZEC", 12, 3), "ho an'ny ny firenena", "ho an'ny firenena"),
    fix(("MAT", 11, 27), "afa-tsy Zanaka", "afa-tsy ny Zanaka"),
    fix(("MRK", 1, 19), "Zebedio, Jaona", "Zebedio, sy Jaona"),
    fix(
        ("MRK", 14, 49),
        "isan'andro Aho an-kianjan'",
        "isan'andro Aho nampianatra teo an-kianjan'",
    ),
    fix(
        ("MRK", 15, 25),
        "nanomboany tamin'ny",
        "nanomboany Azy tamin'ny",
    ),
    fix(
        ("LUK", 6, 6),
        "maty tanana tao",
        "maty tanana ankavanana tao",
    ),
    fix(
        ("LUK", 6, 45),
        "dia mamoaka ny ratsy; fa",
        "dia mamoaka ny ratsy avy amin'ny ratsy; fa",
    ),
    fix(("LUK", 16, 25), "ampifalinay", "ampifalina atỳ"),
    fix(
        ("JHN", 1, 15),
        "Izay avy",
        "Izay avy ao aoriako dia efa tonga eo alohako, satria talohako Izy.",
    ),
    fix(
        ("ACT", 7, 46),
        "nahita fitia anatrehan'",
        "nahita fitia teo anatrehan'",
    ),
    fix(("ACT", 12, 9), "nanaraka ary; ary", "nanaraka azy; ary"),
    fix(
        ("ACT", 13, 44),
        "tao an-tanàna hihaino",
        "tao an-tanàna rehetra hihaino",
    ),
    fix(
        ("ACT", 14, 3),
        "ny tenin'ny fahasoavany",
        "ny tenin'ny fahasoavany ka nampanao azy roa lahy famantarana sy fahagagana.",
    ),
    fix(
        ("ROM", 1, 4),
        "araka ny fahamasinana",
        "araka ny fanahin'ny fahamasinana",
    ),
    fix(
        ("ROM", 11, 15),
        "amin'ny maty ny fandraisana",
        "amin'ny maty va ny fandraisana",
    ),
    fix(("ROM", 11, 17), "teo aminy mba", "teo aminy ka mba"),
    fix(
        ("ROM", 15, 14),
        "fahatsarana ianareo sady",
        "fahatsarana ianareo, dia feno ny fahalalana rehetra sady",
    ),
    fix(
        ("ROM", 15, 31),
        "hankasitrahan'ny ny olona",
        "hankasitrahan'ny olona",
    ),
    fix(
        ("2CO", 6, 16),
        "handeha eo aminy Aho, ary izy",
        "handeha eo aminy; ary ho Andriamaniny Aho, ary izy",
    ),
    fix(
        ("2CO", 11, 4),
        "fanahy hafa izay",
        "fanahy hafa na filazantsara hafa izay",
    ),
    fix(
        ("2CO", 11, 6),
        "tahaka izany amin'ny fahalalana",
        "tahaka izany aho amin'ny fahalalana",
    ),
    fix(("2CO", 12, 18), "aman-karena?", "aman-karena va?"),
    fix(("EPH", 4, 15), "amin'ny ny zavatra", "amin'ny zavatra"),
    fix(
        ("PHP", 2, 12),
        "tahotra ny ny hovitra",
        "tahotra sy ny hovitra",
    ),
    fix(
        ("COL", 3, 17),
        "izany, ka misaora Andriamanitra",
        "izany rehetra izany, ka misaora an'Andriamanitra",
    ),
    fix(("1TH", 2, 13), "miasa anatinareo", "miasa ao anatinareo"),
    fix(
        ("1TH", 2, 14),
        "izay amin'i Kristy",
        "izay ao amin'i Kristy",
    ),
    fix(
        ("1TH", 3, 6),
        "nilaza teny taminay",
        "nilaza teny soa taminay",
    ),
    fix(
        ("1TH", 3, 8),
        "tsara amin'ny Tompo",
        "tsara ao amin'ny Tompo",
    ),
    fix(("1TH", 3, 11), "ho atỳ", "ho atỳ aminareo."),
    fix(
        ("HEB", 3, 15),
        "tamin'ny fahasosorana",
        "tamin'ny andro fahasosorana",
    ),
    fix(
        ("HEB", 10, 2),
        "fieritreretany ny ota",
        "fieritreretany ny amin'ny ota",
    ),
    fix(
        ("HEB", 12, 24),
        "izay tsara lavitra",
        "izay miteny tsara lavitra",
    ),
    fix(
        ("1PE", 2, 1),
        "sy ny ny fihatsaram",
        "sy ny fitaka rehetra sy ny fihatsaram",
    ),
    fix(("1PE", 4, 1), "tamin'ny ny ota", "tamin'ny ota"),
    fix(
        ("2PE", 2, 13),
        "zava-mahafinaritra ny velona",
        "zava-mahafinaritra ny ho velona",
    ),
    fix(("1JN", 1, 10), "ary tsy ato", "ary ny teniny tsy ato"),
    fix(
        ("REV", 6, 6),
        "intelon'ny fatam-bary;",
        "intelon'ny fatam-bary kely;",
    ),
    fix(
        ("REV", 11, 15),
        "lasan'ny ny Tompontsika",
        "lasan'ny Tompontsika",
    ),
];
