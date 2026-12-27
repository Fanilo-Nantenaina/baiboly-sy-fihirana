use super::french;

fn check(cases: &[(&str, &str)]) {
    for (written, expected) in cases {
        assert_eq!(french(written), *expected, "{written}");
        assert_eq!(french(expected), *expected, "une seconde fois : {written}");
    }
}

#[test]
fn high_marks_keep_their_space() {
    check(&[
        ("Hoy Izy:Lazaiko", "Hoy Izy\u{A0}: Lazaiko"),
        ("Iza moa?Izaho!", "Iza moa\u{202F}? Izaho\u{202F}!"),
        ("Ahoana ?!", "Ahoana\u{202F}?!"),
        ("Eny ; tia", "Eny\u{202F}; tia"),
        ("Azy  ihany\u{AD} ! ", "Azy ihany\u{202F}!"),
        ("Fa e\u{A0}! (?)", "Fa e\u{202F}! (?)"),
    ]);
}

#[test]
fn low_marks_touch_their_word() {
    check(&[
        ("mahery sandry ,", "mahery sandry,"),
        ("ambanintsika ,ary firenena", "ambanintsika, ary firenena"),
        ("Tompo,ry tany .", "Tompo, ry tany."),
        ("Ianao.Tompo ô", "Ianao. Tompo ô"),
        ("masina e.Avia", "masina e. Avia"),
        ("ny zanakao..", "ny zanakao."),
        ("ny tsi-finoako. .", "ny tsi-finoako."),
        ("TPM,IFRP", "TPM, IFRP"),
        ("e,’zay", "e, ’zay"),
    ]);
}

#[test]
fn doubled_marks_leave_the_strongest() {
    check(&[
        ("ho azy ihany ; .", "ho azy ihany."),
        ("hovonjena ? .", "hovonjena\u{202F}?"),
        ("ny ray,.", "ny ray."),
        ("sitrapo, ; tsy", "sitrapo\u{202F}; tsy"),
        ("o ! ; ah", "o\u{202F}! ah"),
        ("voaary. -- .", "voaary."),
    ]);
}

#[test]
fn suspension_points_are_one_sign() {
    check(&[
        ("Fiadanana .....", "Fiadanana…"),
        ("Ilay marina . . . Izy", "Ilay marina… Izy"),
        ("ô,... ry volana ô, ...", "ô… ry volana ô…"),
        ("(Tsy mba ... hisy)", "(Tsy mba… hisy)"),
        ("e, ……Mamelo", "e… Mamelo"),
        ("Zañahary e!... (2)", "Zañahary e\u{202F}!… (2)"),
        ("ny ratsy - ...", "ny ratsy…"),
        ("hoe: ...", "hoe\u{A0}: …"),
        ("mankato, ..sns.", "mankato… sns."),
    ]);
}

#[test]
fn quotes_are_french() {
    check(&[
        (
            "hoe: \"Zanako Hianao\" (Sal. 2:7).",
            "hoe\u{A0}: «\u{A0}Zanako Hianao\u{A0}» (Sal. 2:7).",
        ),
        ("\" Momba ahy", "«\u{A0}Momba ahy"),
        ("Ry “Theotokos” ô", "Ry «\u{A0}Theotokos\u{A0}» ô"),
        ("halehanay ”.", "halehanay\u{A0}»."),
        ("«Aza ela,» hoy izy", "«\u{A0}Aza ela,\u{A0}» hoy izy"),
        ("« Hoy izy: “Avia” »", "«\u{A0}Hoy izy\u{A0}: “Avia”\u{A0}»"),
        ("(\"Avia\")", "(«\u{A0}Avia\u{A0}»)"),
    ]);
}

#[test]
fn brackets_are_closed_up() {
    check(&[
        ("( RAJAONA J.P)", "(RAJAONA J.P)"),
        ("(Sal. 149 ) ·", "(Sal. 149) ·"),
        ("androany(Isa 29. 10)", "androany (Isa 29. 10)"),
        ("t'aime(bis)", "t’aime (bis)"),
        ("(indroa)Vatolampy", "(indroa) Vatolampy"),
        ("ny hevitr(a) izany", "ny hevitr(a) izany"),
        ("ny (ha)kanosanay", "ny (ha)kanosanay"),
        ("ny ( sy ) namasininy", "ny (sy) namasininy"),
        ("Sal. 22(23)", "Sal. 22(23)"),
    ]);
}

#[test]
fn dashes_are_not_hyphens() {
    check(&[
        ("-- Eny Tompo ô", "—\u{A0}Eny Tompo ô"),
        ("-Ilay fahafatesana", "—\u{A0}Ilay fahafatesana"),
        ("Aho! -- Hiroso", "Aho\u{202F}! – Hiroso"),
        ("Tompontsika - rehefa", "Tompontsika – rehefa"),
        ("nanaratsy ahy,- fa", "nanaratsy ahy, – fa"),
        ("ihaino azy- (in-2)", "ihaino azy – (in-2)"),
        ("LAMESA — Vavaka", "LAMESA — Vavaka"),
        ("Josefa ô, (-ô)", "Josefa ô, (– ô)"),
        ("maha-olona 13-14", "maha-olona 13-14"),
        ("2 - Tsy omby", "2 - Tsy omby"),
        ("mandra-", "mandra-"),
    ]);
}

#[test]
fn signs_inside_a_word_stay() {
    check(&[
        ("Jaona 3:16", "Jaona 3:16"),
        ("Ta.Li.Fa", "Ta.Li.Fa"),
        ("S . AFF", "S. AFF"),
        (
            "fjkm.mg sy https://katolika.org",
            "fjkm.mg sy https://katolika.org",
        ),
        (":,: Tsahiviko :,:", ":,: Tsahiviko :,:"),
        ("Jehovah ô!:,:", "Jehovah ô\u{202F}! :,:"),
        ("Rah' tsy ho' aho", "Rah’ tsy ho’ aho"),
    ]);
}

#[test]
fn each_line_is_read_alone() {
    assert_eq!(french("Avia !\n- Eny"), "Avia\u{202F}!\n—\u{A0}Eny");
    assert_eq!(french(""), "");
}
