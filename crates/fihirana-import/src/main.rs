use fihirana_core::moments::{Moment, MomentHymns};
use fihirana_core::profile::{self, Profile};
use fihirana_import::bible::{headings::Headings, page_layout::PageLayout};
use fihirana_import::hymns::{model::RawHymn, sections::Sections};
use fihirana_import::{bible, echoes, hymns, litorjia, pack, perikopa, report::Report};
use serde::Serialize;
use serde_json::json;
use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::{env, fs, process};

type Res<T> = Result<T, Box<dyn std::error::Error>>;

const HYMNALS: [(&str, &str, &str, &str); 3] = [
    ("ffpm", "Fihirana FFPM", "ffpm", "01_fihirana_ffpm.json"),
    (
        "fanampiny",
        "Fihirana Fanampiny",
        "ff",
        "02_fihirana_fanampiny.json",
    ),
    ("antema", "Antema", "ant", "03_antema.json"),
];

const MOMENTS: [(Moment, &str, [u32; 2]); 10] = [
    (Moment::Advent, "Ny fihaviany", [37, 52]),
    (Moment::Christmas, "Ny fahaterahany", [53, 82]),
    (Moment::YearEnd, "Amin’ny faran’ny taona", [742, 745]),
    (Moment::NewYear, "Amin’ny taom-baovao", [746, 752]),
    (
        Moment::Passion,
        "Ny fijaliany sy ny fahafatesany",
        [88, 122],
    ),
    (Moment::Easter, "Ny fitsanganany", [123, 146]),
    (Moment::Ascension, "Ny fiakarany", [147, 159]),
    (Moment::Pentecost, "Ny Fanahy Masina", [174, 189]),
    (Moment::Morning, "Amin’ny maraina", [713, 717]),
    (Moment::Evening, "Amin’ny hariva", [718, 726]),
];

fn profiles() -> Vec<Profile> {
    let moments = MOMENTS.map(|(moment, title, hymns)| MomentHymns {
        moment,
        title: title.into(),
        hymns,
    });
    vec![Profile {
        moments: moments.into(),
        id: "flm".into(),
        name: "Fiangonana Loterana Malagasy".into(),
        hymnal: "ffpm".into(),
        lectionary: "perikopa/flm".into(),
        liturgy: "litorjia/flm".into(),
    }]
}

fn write_json(path: &Path, value: &impl Serialize) -> Res<()> {
    fs::create_dir_all(path.parent().expect("chemin avec parent"))?;
    fs::write(path, serde_json::to_string_pretty(value)?)?;
    Ok(())
}

fn run(sources: &Path, out: &Path) -> Res<()> {
    let mut report = Report::default();

    let raw_books = bible::mybible::read(&sources.join("MG-Bible-65/MG65.SQLite3"))?;
    let mut books = bible::build(raw_books, &mut report);
    let headings_file = sources.join("corrections/baiboly-lohateny.txt");
    if headings_file.exists() {
        Headings::parse(&fs::read_to_string(headings_file)?, &mut report)
            .apply(&mut books, &mut report);
    }
    let layout_file = sources.join("corrections/baiboly-mise-en-page.txt");
    if layout_file.exists() {
        PageLayout::parse(&fs::read_to_string(layout_file)?, &mut report)
            .apply(&mut books, &mut report);
    }
    let mut index = Vec::new();
    for b in &books {
        write_json(&out.join(format!("baiboly/{}.json", b.id)), b)?;
        index.push(json!({ "id": b.id, "order": b.order, "testament": b.testament, "name": b.name,
            "title": b.title, "abbrev": b.abbrev, "aliases": b.aliases, "chapters": b.chapters.len() }));
    }
    write_json(&out.join("baiboly/livres.json"), &index)?;
    let verses: usize = books
        .iter()
        .flat_map(|b| &b.chapters)
        .map(|c| c.verses.len())
        .sum();

    let mut hymn_counts = Vec::new();
    let mut hymnals = Vec::new();
    for (id, name, abbrev, file) in HYMNALS {
        let mut raw: BTreeMap<String, RawHymn> = serde_json::from_str(&fs::read_to_string(
            sources.join("Fihirana-FFPM").join(file),
        )?)?;
        let corrections = sources.join("corrections").join(file);
        if corrections.exists() {
            let fixes: BTreeMap<String, RawHymn> =
                serde_json::from_str(&fs::read_to_string(corrections)?)?;
            for _ in &fixes {
                report.fixed("Fihirana : chant saisi à la main");
            }
            raw.extend(fixes);
        }
        let mut hymnal = hymns::build(id, name, abbrev, raw, &mut report);
        let sections = sources.join(format!("corrections/fizarana-{id}.txt"));
        if sections.exists() {
            Sections::parse(&fs::read_to_string(sections)?, &mut report)
                .apply(&mut hymnal, &mut report);
        }
        hymn_counts.push(format!("{name} : {}", hymnal.hymns.len()));
        write_json(&out.join(format!("fihirana/{id}.json")), &hymnal)?;
        hymnals.push(hymnal);
    }

    let perikopa_file = sources.join("corrections/perikopa-flm.txt");
    let mut sundays = Vec::new();
    let profiles = profiles();
    let mut documents = vec![(profile::DOCUMENT, serde_json::to_string(&profiles)?)];
    if perikopa_file.exists() {
        let parsed = perikopa::parse(&fs::read_to_string(perikopa_file)?, &mut report);
        write_json(&out.join("perikopa/flm.json"), &parsed)?;
        documents.push(("perikopa/flm", serde_json::to_string(&parsed)?));
        sundays = parsed;
    }

    let litorjia_file = sources.join("corrections/litorjia-flm.txt");
    if litorjia_file.exists() {
        let parsed = litorjia::parse(&fs::read_to_string(litorjia_file)?, &mut report);
        write_json(&out.join("litorjia/flm.json"), &parsed)?;
        documents.push(("litorjia/flm", serde_json::to_string(&parsed)?));
    }

    let echoes = echoes::find(&books, &hymnals, &profiles[0].hymnal, &sundays);
    println!(
        "rapprochements : {} entre versets, {} entre chants et versets",
        echoes.verses.len(),
        echoes.hymns.len()
    );
    pack::write(
        &out.join("fihirana.sqlite"),
        &books,
        &hymnals,
        &documents,
        &echoes,
    )?;

    let title = format!(
        "Rapport d’import — Baiboly : {} livres, {verses} versets ; {} ; Perikopa : {}",
        books.len(),
        hymn_counts.join(", "),
        sundays.len()
    );
    fs::write(out.join("RAPPORT.md"), report.to_markdown(&title))?;
    println!(
        "{title}\n{} point(s) à relire → {}",
        report.review_count(),
        out.join("RAPPORT.md").display()
    );
    Ok(())
}

fn main() {
    let args: Vec<PathBuf> = env::args_os().skip(1).map(PathBuf::from).collect();
    let [sources, out] = args.as_slice() else {
        eprintln!("usage : fihirana-import <dossier-sources> <dossier-sortie>");
        process::exit(2);
    };
    if let Err(e) = run(sources, out) {
        eprintln!("erreur : {e}");
        process::exit(1);
    }
}
