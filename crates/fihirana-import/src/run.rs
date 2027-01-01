//! L’import de bout en bout : des sources au contenu, relu par le moteur de l’app.

use crate::bible::{self, headings::Headings, model::Book, page_layout::PageLayout};
use crate::echoes::{self, Family};
use crate::hymns::model::{Hymnal, RawHymn};
use crate::hymns::{self, katolika, sections::Sections};
use crate::liturgy_sources::Library;
use crate::output::Output;
use crate::report::Report;
use crate::sources::{Res, Sources};
use crate::{
    churches, hymn_places, landmarks, lectionaries, litorjia, pack, parts, prayers, proof, rites,
    solfa,
};
use fihirana_core::prayers::{self as prayer_books, PrayerGroup};
use fihirana_core::profile::{self, Profile};
use fihirana_core::reference::BookIndex;
use fihirana_store::SqliteRepository;
use serde_json::json;
use std::collections::BTreeMap;
use std::fs;
use std::path::Path;

const LANDMARKS: &str = "reperes.txt";

struct Source {
    id: &'static str,
    name: &'static str,
    abbrev: &'static str,
    file: &'static str,
    /// Des chants saisis à la main, et les parties du livre.
    typed: bool,
    sections: bool,
}

const HYMNALS: [Source; 3] = [
    Source {
        id: "ffpm",
        name: "Fihirana FFPM",
        abbrev: "ffpm",
        file: "01_fihirana_ffpm.json",
        typed: true,
        sections: true,
    },
    Source {
        id: "fanampiny",
        name: "Fihirana Fanampiny",
        abbrev: "ff",
        file: "02_fihirana_fanampiny.json",
        typed: true,
        sections: false,
    },
    Source {
        id: "antema",
        name: "Antema",
        abbrev: "ant",
        file: "03_antema.json",
        typed: false,
        sections: false,
    },
];
/// Seul culte dont on a les partitions.
const SCORED: &str = "litorjia/flm";

/// Combien de points l’import laisse derrière lui.
pub struct Outcome {
    pub faults: usize,
    pub new_doubts: usize,
}

fn bible(sources: &Sources, out: &Output, report: &mut Report) -> Res<Vec<Book>> {
    let raw = bible::mybible::read(&sources.path("MG-Bible-65/MG65.SQLite3"))?;
    let mut books = bible::build(raw, report);
    let headings = sources.typed("baiboly-lohateny.txt")?;
    Headings::parse(&headings, report).apply(&mut books, report);
    let layout = sources.typed("baiboly-mise-en-page.txt")?;
    PageLayout::parse(&layout, report).apply(&mut books, report);
    let mut index = Vec::new();
    for b in &books {
        out.json(&format!("baiboly/{}", b.id), b)?;
        index.push(json!({ "id": b.id, "order": b.order, "testament": b.testament, "name": b.name,
            "title": b.title, "abbrev": b.abbrev, "aliases": b.aliases, "chapters": b.chapters.len() }));
    }
    out.json("baiboly/livres", &index)?;
    Ok(books)
}

fn hymnal(source: Source, sources: &Sources, out: &Output, report: &mut Report) -> Res<Hymnal> {
    let Source {
        id,
        name,
        abbrev,
        file,
        typed,
        sections,
    } = source;
    let mut raw: BTreeMap<String, RawHymn> = sources.json(&format!("Fihirana-FFPM/{file}"))?;
    if typed {
        let typed: BTreeMap<String, RawHymn> = sources.typed_json(file)?;
        for _ in &typed {
            report.fixed("Fihirana : chant saisi à la main");
        }
        raw.extend(typed);
    }
    let mut hymnal = hymns::build(id, name, abbrev, raw, report);
    if sections {
        let sections = sources.typed(&format!("fizarana-{id}.txt"))?;
        Sections::parse(&sections, report).apply(&mut hymnal, report);
    }
    out.json(&format!("fihirana/{id}"), &hymnal)?;
    Ok(hymnal)
}

/// Liturgie et autres cérémonies d’une Église : « litorjia/flm » est saisie dans `litorjia-flm.txt`, ses
/// partitions dans `litorjia-flm-solfa.json`.
fn ceremonies(
    sources: &Sources,
    out: &mut Output,
    profile: &Profile,
    library: &Library,
    report: &mut Report,
) -> Res<()> {
    let liturgy = profile.liturgy.iter().map(|source| &source.document);
    let rites = profile.rites.iter().map(|rite| &rite.document);
    for document in liturgy.chain(rites) {
        let name = document.replace('/', "-");
        let mut services = litorjia::parse(&sources.typed(&format!("{name}.txt"))?, report);
        library.complete(&mut services, report);
        hymn_places::assign(document, &mut services, report);
        if document == SCORED {
            let scores = sources.typed_json(&format!("{name}-solfa.json"))?;
            solfa::place(&mut services, scores, report);
        }
        out.document(document, &services)?;
    }
    Ok(())
}

/// Les autres cérémonies, quand le livre de l’Église est saisi : chacune a son document, et toutes se
/// relisent dans un seul fichier.
fn rite_book(
    sources: &Sources,
    out: &mut Output,
    profile: &mut Profile,
    library: &Library,
    report: &mut Report,
) -> Res<()> {
    let Some(book) = rites::book_of(&profile.id) else {
        return Ok(());
    };
    let written = rites::parse(&profile.id, &sources.typed(&book)?, report);
    let (rites, mut services): (Vec<_>, Vec<_>) = written.into_iter().unzip();
    library.complete(&mut services, report);
    for (rite, service) in rites.iter().zip(&services) {
        let document = serde_json::to_string(&[service])?;
        out.documents.push((rite.document.clone(), document));
    }
    profile.rites.extend(rites);
    out.json(&format!("ritoaly/{}", profile.id), &services)
}

/// Le livre de prières d’une Église ; toutes en ont un.
fn prayer_book(
    sources: &Sources,
    out: &Output,
    church: &str,
    library: &Library,
    report: &mut Report,
) -> Res<Vec<PrayerGroup>> {
    let text = sources.typed(&format!("vavaka-{church}.txt"))?;
    let groups = prayers::parse(&text, library, report);
    out.json(&prayer_books::document(church), &groups)?;
    Ok(groups)
}

fn title(books: &[Book], hymnals: &[Hymnal], catholic: usize, sundays: usize) -> String {
    let chapters = books.iter().flat_map(|book| &book.chapters);
    let verses: usize = chapters.map(|chapter| chapter.verses.len()).sum();
    let hymns = hymnals
        .iter()
        .map(|h| format!("{} : {}", h.name, h.hymns.len()));
    format!(
        "Rapport d’import — Baiboly : {} livres, {verses} versets ; {} ; \
         Hira katolika : {catholic} ; Perikopa : {sundays}",
        books.len(),
        hymns.collect::<Vec<_>>().join(", "),
    )
}

pub fn run(sources: &Path, out: &Path) -> Res<Outcome> {
    let sources = &Sources(sources);
    let out = &mut Output::new(out);
    let mut report = Report::knowing(&sources.typed("doutes-connus.txt")?);

    let books = bible(sources, out, &mut report)?;
    let mut hymnals = Vec::new();
    for source in HYMNALS {
        hymnals.push(hymnal(source, sources, out, &mut report)?);
    }
    let raw: Vec<katolika::RawHymn> = sources.json("Fihirana-Katolika/hira.json")?;
    let catholic = katolika::collect(&raw, &mut report);
    for hymnal in &catholic.hymnals {
        out.json(&format!("fihirana/{}", hymnal.id), hymnal)?;
    }
    let sundays = lectionaries::collect(sources, &books, out, &mut report)?;

    let ids: Vec<&str> = catholic.hymnals.iter().map(|h| h.id).collect();
    let mut profiles = churches::profiles(&ids, &catholic.themes);
    let index = BookIndex::new(&echoes::names(&books));
    let mut prayers = Vec::new();
    for profile in &mut profiles {
        let mut known = hymnals.iter().chain(&catholic.hymnals);
        let library = Library {
            books: &books,
            index: &index,
            hymnal: known.find(|h| h.id == profile.main_hymnal()),
        };
        ceremonies(sources, out, profile, &library, &mut report)?;
        rite_book(sources, out, profile, &library, &mut report)?;
        let book = prayer_book(sources, out, &profile.id, &library, &mut report)?;
        prayers.push((profile.id.clone(), book));
    }
    let profiles = serde_json::to_string(&profiles)?;
    out.documents.push((profile::DOCUMENT.into(), profiles));

    let title = title(&books, &hymnals, catholic.copies.len(), sundays.len());
    let families = [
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
    ];
    let echoes = echoes::find(&books, &families);
    let contents = parts::Contents {
        books: &books,
        families: &[(&hymnals, &[]), (&catholic.hymnals, &catholic.copies)],
        prayer_books: &prayers,
        documents: &out.documents,
        echoes: &echoes,
    };
    let pack = out.path("fihirana.sqlite");
    pack::write(&pack, &contents)?;
    parts::write(&out.path("web"), &contents)?;

    let reread = SqliteRepository::open(&pack)?;
    proof::check(&reread, &mut report)?;
    let landmarks = landmarks::written(&reread)?;
    landmarks::check(&sources.typed(LANDMARKS)?, &landmarks, &mut report);
    fs::write(out.path(LANDMARKS), landmarks)?;
    fs::write(out.path("doutes.txt"), report.doubts())?;
    fs::write(out.path("RAPPORT.md"), report.to_markdown(&title))?;
    println!("{title}");
    Ok(Outcome {
        faults: report.fault_count(),
        new_doubts: report.new_doubts(),
    })
}
