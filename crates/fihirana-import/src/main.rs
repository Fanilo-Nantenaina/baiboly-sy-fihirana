use fihirana_core::calendar;
use fihirana_core::lectionary::DatedDay;
use fihirana_core::lectionary::merged;
use fihirana_core::prayers::{self as prayer_books, PrayerGroup};
use fihirana_core::profile::{self, Profile};
use fihirana_core::reference::BookIndex;
use fihirana_import::bible::{headings::Headings, page_layout::PageLayout};
use fihirana_import::echoes::Family;
use fihirana_import::hymns::katolika::{self, Collection};
use fihirana_import::hymns::{model::RawHymn, sections::Sections};
use fihirana_import::liturgy_sources::Library;
use fihirana_import::{
    bible, churches, daily, echoes, feast_dates, hymn_places, hymns, litorjia, pack, parts,
    perikopa, perikopa_roman, prayers, report::Report, solfa,
};
use fihirana_sources::fjkm;
use fihirana_sources::references::Reader;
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

fn write_json(path: &Path, value: &impl Serialize) -> Res<()> {
    fs::create_dir_all(path.parent().expect("chemin avec parent"))?;
    fs::write(path, serde_json::to_string_pretty(value)?)?;
    Ok(())
}

fn catholic_hymns(sources: &Path, report: &mut Report) -> Res<Collection> {
    let raw: Vec<katolika::RawHymn> = serde_json::from_str(&fs::read_to_string(
        sources.join("Fihirana-Katolika/hira.json"),
    )?)?;
    Ok(katolika::collect(&raw, report))
}

fn perikopa_flm(sources: &Path, out: &Path, report: &mut Report) -> Res<Vec<perikopa::Sunday>> {
    let text = fs::read_to_string(sources.join("corrections/perikopa-flm.txt"))?;
    let sundays = perikopa::parse(&text, report);
    perikopa::check_calendar(&sundays, calendar::advent(2026), report);
    write_json(&out.join("perikopa/flm.json"), &sundays)?;
    Ok(sundays)
}

fn fjkm_days(sources: &Path, reader: &Reader) -> Res<Vec<DatedDay>> {
    let mut pages: Vec<PathBuf> = fs::read_dir(sources.join("Perikopa-FJKM"))?
        .map(|entry| Ok(entry?.path()))
        .collect::<Res<_>>()?;
    pages.sort();
    let mut days = Vec::new();
    for page in pages.iter().rev() {
        let published = fjkm::days(&fs::read_to_string(page)?, reader);
        let published = published.into_iter().map(feast_dates::corrected).collect();
        days = merged(days, published);
    }
    Ok(days)
}

type Documents = Vec<(String, String)>;

fn lectionaries(
    sources: &Path,
    out: &Path,
    books: &[bible::model::Book],
    report: &mut Report,
) -> Res<Documents> {
    let names = echoes::names(books);
    let reader = Reader::new(&names);
    let mut documents = Documents::new();
    let days = fjkm_days(sources, &reader)?;
    write_json(&out.join("perikopa/fjkm.json"), &days)?;
    documents.push(("perikopa/fjkm".into(), serde_json::to_string(&days)?));
    let text = fs::read_to_string(sources.join("corrections/perikopa-katolika.txt"))?;
    let days = perikopa_roman::parse(&text, &reader, report);
    write_json(&out.join("perikopa/katolika.json"), &days)?;
    documents.push(("perikopa/katolika".into(), serde_json::to_string(&days)?));
    let text = fs::read_to_string(sources.join("corrections/andinin-teny.txt"))?;
    let picks = daily::parse(&text, books, &BookIndex::new(&names), report);
    write_json(&out.join("andininy.json"), &picks)?;
    documents.push((
        fihirana_core::daily::DOCUMENT.into(),
        serde_json::to_string(&picks)?,
    ));
    Ok(documents)
}

/// Liturgie et autres cérémonies d’une Église : « litorjia/flm » est saisie dans `litorjia-flm.txt`, ses
/// partitions dans `litorjia-flm-solfa.json`.
fn ceremonies(
    sources: &Path,
    out: &Path,
    profile: &Profile,
    library: &Library,
    report: &mut Report,
) -> Res<Documents> {
    let liturgy = profile.liturgy.iter().map(|source| &source.document);
    let rites = profile.rites.iter().map(|rite| &rite.document);
    let mut documents = Documents::new();
    for document in liturgy.chain(rites) {
        let name = document.replace('/', "-");
        let text = fs::read_to_string(sources.join(format!("corrections/{name}.txt")))?;
        let scores = sources.join(format!("corrections/{name}-solfa.json"));
        let mut services = litorjia::parse(&text, report);
        library.complete(&mut services, report);
        hymn_places::assign(document, &mut services, report);
        if scores.exists() {
            let scores = serde_json::from_str(&fs::read_to_string(scores)?)?;
            solfa::place(&mut services, scores, report);
        }
        write_json(&out.join(format!("{document}.json")), &services)?;
        documents.push((document.clone(), serde_json::to_string(&services)?));
    }
    Ok(documents)
}

/// Le livre de prières d’une Église ; toutes en ont un.
fn prayer_book(
    sources: &Path,
    out: &Path,
    church: &str,
    library: &Library,
    report: &mut Report,
) -> Res<Vec<PrayerGroup>> {
    let text = fs::read_to_string(sources.join(format!("corrections/vavaka-{church}.txt")))?;
    let groups = prayers::parse(&text, library, report);
    let document = prayer_books::document(church);
    write_json(&out.join(format!("{document}.json")), &groups)?;
    Ok(groups)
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

    let catholic = catholic_hymns(sources, &mut report)?;
    let mut documents = lectionaries(sources, out, &books, &mut report)?;
    let sundays = perikopa_flm(sources, out, &mut report)?;
    documents.push(("perikopa/flm".into(), serde_json::to_string(&sundays)?));
    let ids: Vec<&str> = catholic.hymnals.iter().map(|h| h.id).collect();
    let profiles = churches::profiles(&ids, &catholic.themes);
    documents.push((profile::DOCUMENT.into(), serde_json::to_string(&profiles)?));
    let index = BookIndex::new(&echoes::names(&books));
    let mut prayers = Vec::new();
    for profile in &profiles {
        let known = hymnals.iter().chain(&catholic.hymnals);
        let library = Library {
            books: &books,
            index: &index,
            hymnal: known.into_iter().find(|h| h.id == profile.main_hymnal()),
        };
        documents.extend(ceremonies(sources, out, profile, &library, &mut report)?);
        let book = prayer_book(sources, out, &profile.id, &library, &mut report)?;
        prayers.push((profile.id.clone(), book));
    }

    let echoes = echoes::find(
        &books,
        &[
            Family {
                hymnals: &hymnals,
                sundays: &sundays,
                copies: &[],
            },
            Family {
                hymnals: &catholic.hymnals,
                sundays: &[],
                copies: &catholic.copies,
            },
        ],
    );
    hymn_counts.push(format!("Hira katolika : {}", catholic.copies.len()));
    let first_catholic = hymnals.len();
    hymnals.extend(catholic.hymnals);
    println!(
        "rapprochements : {} entre versets, {} entre chants et versets",
        echoes.verses.len(),
        echoes.hymns.len()
    );
    let contents = parts::Contents {
        books: &books,
        families: &[
            (&hymnals[..first_catholic], &[]),
            (&hymnals[first_catholic..], &catholic.copies),
        ],
        prayer_books: &prayers,
        documents: &documents,
        echoes: &echoes,
    };
    pack::write(&out.join("fihirana.sqlite"), &contents)?;
    let weight = parts::write(&out.join("web"), &contents)?;
    println!("app web : {} Ko de textes", weight / 1024);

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
