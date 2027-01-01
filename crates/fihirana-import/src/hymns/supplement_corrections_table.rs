//! Fautes certaines des Fanampiny et des antema, à côté de celles du recueil FFPM.

use super::corrections_table::Place;
use crate::corrections::Correction;

const fn other(at: Place, from: &'static str, to: &'static str) -> Correction<Place> {
    Correction { at, from, to }
}

pub const SUPPLEMENT_CORRECTIONS: &[Correction<Place>] = &[
    other(
        ("antema", 7, 1),
        "mpanota ki hohomboana",
        "mpanota ka hohomboana",
    ),
    other(("antema", 4, 1), "fahamrinana", "fahamarinana"),
    other(("antema", 7, 1), "lzy", "Izy"),
    other(("antema", 10, 1), "tranom¬panjakana", "tranom-panjakana"),
    other(("antema", 10, 1), "any zona", "any Ziona"),
    other(("antema", 22, 1), "nyvoadinay", "ny voadinay"),
    other(
        ("fanampiny", 19, 1),
        "Lala-marina, lala-tsambatra",
        "Lala-marina itondrany, lala-tsambatra",
    ),
    other(("fanampiny", 20, 2), "tontonlo", "tontolo"),
    other(
        ("fanampiny", 21, 1),
        "Mahatoky ..sns.",
        "Mahatoky ka tokony hekena\nAmin'ny fankasitrahana rehetra\nIzao teny izao (2)\nTonga teny ambonin'ny tany\nKristy Jesoa ;\nHamonjy ny mpanota,\nAry amin'ireny izaho\n(Izaho) 3\nAmin'ireny, izaho no lohany.",
    ),
    other(("fanampiny", 33, 2), "manoa\nny asa", "manao\nny asa"),
    other(("fanampiny", 37, 1), "lzay", "Izay"),
    other(("fanampiny", 1, 0), "any maraina", "ny maraina"),
    other(("fanampiny", 65, 1), "ny masinao", "ny olonao masina"),
    other(
        ("fanampiny", 65, 1),
        "Ka miteny ny herinao, mampahafantatra ny herinao.",
        "Sady miresaka ny herinao, ny herinao.",
    ),
    other(
        ("fanampiny", 65, 2),
        "Ary ny fanapahanao haharitra amin'ny taranaka rehetra.\nMahatoky Jehovah amin'ny teniny rehetra,\nAry mamindra fo amin'ny asanao rehetra.",
        "Ary hihatra amin'ny taranaka fara mandimby ny fanapahanao,\nAry hihatra amin'ny taranaka fara mandimby ny fanapahanao.",
    ),
    other(
        ("fanampiny", 1, 3),
        "ny dia\n",
        "ny dia\n’Lay finoana ao anaty\n",
    ),
    other(
        ("fanampiny", 5, 1),
        "\nVelona ianareo",
        "\nHo velona ianareo",
    ),
    other(
        ("fanampiny", 5, 2),
        "\nVelona ianareo",
        "\nHo velona ianareo",
    ),
    other(("fanampiny", 18, 1), "hitarika", "hiatrika"),
    other(("fanampiny", 18, 2), "(Ary ko)", "(Ary koa)"),
    other(("fanampiny", 19, 3), "namotosany", "namontosany"),
    other(("fanampiny", 20, 2), "fankam-panahy", "fakam-panahy"),
    other(("fanampiny", 20, 2), "Tsinotsinona", "Tsinontsinona"),
    other(
        ("fanampiny", 22, 2),
        "manatona Ahy\"",
        "manatona Ahy\nTsy ho laviko mihitsy\"",
    ),
    other(("fanampiny", 23, 0), "mandala ", "mandalo "),
    other(
        ("fanampiny", 23, 0),
        "Ianteherana,\n",
        "Ianteherana,\nBe no efa voa ka mamoy fo\n",
    ),
    other(("fanampiny", 25, 1), "maneho\nAnao", "maneho\nanio"),
    other(("fanampiny", 25, 1), "fanakena", "fanekena"),
    other(
        ("fanampiny", 25, 2),
        "ho aviko apetraka",
        "hoaviko apetrako",
    ),
    other(("fanampiny", 31, 1), "hitondray", "itondray"),
    other(("fanampiny", 33, 1), "ny nandà", "ny handà"),
    other(("fanampiny", 33, 2), "maintso", "miantso"),
    other(("fanampiny", 38, 3), "hipetra ", "hipetraka "),
    other(
        ("fanampiny", 41, 3),
        "na ny\nFasan'aza dia ny\nFahafatesana",
        "na ny fasan'aza\nDia ny fahafatesana",
    ),
    other(
        ("fanampiny", 41, 6),
        "na ny\nFasan'aza dia \nNy fahafatesana",
        "na ny fasan'aza\nDia ny fahafatesana",
    ),
    other(
        ("fanampiny", 47, 0),
        "(Jesosy Tompo\nsy Mpamonjy tia)\nNo fiainana",
        "(Jesosy Tompo sy Mpamonjy tia)\nNo fiainana",
    ),
    other(
        ("fanampiny", 47, 0),
        "(Jesosy Tompo\nsy Mpamonjy tia)\nNo hany",
        "(Jesosy Tompo sy Mpamonjy tia)\nNo hany",
    ),
    other(
        ("fanampiny", 48, 1),
        "am-bavanay\nhoe: Ampy ho anay\nny",
        "am-bavanay hoe:\nAmpy ho anay ny",
    ),
    other(
        ("fanampiny", 48, 2),
        "hideranay\nhoe: Ampy ho anay\nny",
        "hideranay hoe:\nAmpy ho anay ny",
    ),
    other(("fanampiny", 55, 0), "amin' tahotra", "amin-tahotra"),
    other(("fanampiny", 42, 1), "lazanao", "lasanao"),
    other(("fanampiny", 44, 3), "izay aza mahasoa", "izay asa mahasoa"),
    other(("fanampiny", 49, 2), "re izahay", "re izany"),
    other(("fanampiny", 50, 1), "misa fatratra", "miasa fatratra"),
    other(("fanampiny", 50, 1), "ao ny Manaiky", "ao ny fo manaiky"),
    other(("fanampiny", 50, 3), "fihezahanao", "fiezahanao"),
    other(
        ("fanampiny", 54, 1),
        "anaty\nNy finoana",
        "anatin’ny finoana",
    ),
    other(("antema", 8, 1), "samy tiony", "samy tiany"),
    other(("antema", 9, 1), "fiandriananan\n", "fiandrianana\n"),
    other(("antema", 12, 1), "Menatre", "Menatra"),
    other(
        ("antema", 24, 1),
        "Anao voavotrao\nSaotra",
        "Anao izahay voavotrao.\nSaotra",
    ),
    other(
        ("antema", 2, 1),
        "moa no\nmitanondrika",
        "moa no mitanondrika",
    ),
    other(
        ("antema", 2, 1),
        "Manantenà ny\nTomponao",
        "Manantenà ny Tomponao",
    ),
    other(
        ("antema", 5, 1),
        "ka mandria\nfahizay",
        "ka mandria fahizay",
    ),
    other(("antema", 5, 1), "Fa jehovah", "Fa Jehovah"),
    other(("antema", 5, 1), "aza kivy\nfo..", "aza kivy fo."),
    other(
        ("antema", 5, 1),
        "ny faneva no\natsangano",
        "ny faneva no atsangano",
    ),
    other(("antema", 11, 1), "mandrakizay\ndoria", "mandrakizay doria"),
    other(("antema", 11, 1), "ho tonga\naminao", "ho tonga aminao"),
    // Fin du titre de l’antema, restée en tête du texte.
    other(("antema", 8, 1), "hoderaiko\nMandrakizay", "Mandrakizay"),
    other(("antema", 10, 1), "Ziona!\nO!", "O!"),
    other(("antema", 13, 1), "asanao\nAkory", "Akory"),
    other(
        ("antema", 14, 1),
        "miakanjo fotsy lava\nHaleloia",
        "Haleloia",
    ),
    other(("antema", 15, 1), "indrindra\nVoninahitra", "Voninahitra"),
    other(
        ("antema", 17, 1),
        "amin'ny tendrombohitra aho\nManopy",
        "Manopy",
    ),
    other(("antema", 18, 1), "Mpanjaka Tompo Tsara\nSaotra", "Saotra"),
    other(("antema", 19, 1), "anareo\nDidy", "Didy"),
    other(("antema", 21, 1), "Vatolampy\n:,:", ":,:"),
    other(("antema", 22, 1), "mandrakizay\nJehovah", "Jehovah"),
    other(("antema", 23, 1), "Andriamanitra ô\nHoderaina", "Hoderaina"),
    other(
        ("fanampiny", 43, 3),
        "\nNy sandriko no hiaro",
        "\n\n4 - Ny sandriko no hiaro",
    ),
    // La deuxième strophe était comptée dans le refrain.
    other(
        ("fanampiny", 53, 0),
        "\nNy asa izay\nnataon'i Jesoa\nDia tsapako ao am-po\nFa tsy dia toy inona\nsy bitika tokoa\nNefa na izany aza\ndia inoako koa\nFa 'zay kely vitako :\nhitera-bokatsoa.",
        "",
    ),
    other(
        ("fanampiny", 53, 2),
        "Na ho lava",
        "Ny asa izay nataon'i Jesoa\nDia tsapako ao am-po\nFa tsy dia toy inona sy bitika tokoa\nNefa na izany aza dia inoako koa\nFa 'zay kely vitako : hitera-bokatsoa.\n\n3 - Na ho lava",
    ),
    // Le texte chanté de la partition ; la suite du psaume n’y est pas mise en musique.
    other(
        ("fanampiny", 89, 2),
        "ny alim-panandriany,\nKa homan-kanina amin'ny fahasahiranana;\nFa omena Jehovah ny tiany na dia matory aza izy.\nIndro",
        "ny alim-pandry,\nKa homana ny hanina azo amin'ny fahasahiranana.\nIzany anefa dia omeny izay ho an'ny malalany,\nNa dia matory aza izy.\n\n3 - Indro",
    ),
];
