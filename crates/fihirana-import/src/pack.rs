use crate::bible::model::Book;
use crate::echoes::Echoes;
use crate::hymns::model::Hymnal;
use fihirana_core::liturgy::Voice;
use fihirana_core::prayers::{self, Prayer, PrayerGroup};
use fihirana_store::schema;
use rusqlite::{Connection, params};
use std::fs;
use std::path::Path;

fn words(prayer: &Prayer) -> String {
    let said = prayer.steps.iter().filter(|s| s.voice != Voice::Rubric);
    let titles = [&prayer.title].into_iter().chain(&prayer.subtitle);
    let lines: Vec<&str> = titles
        .chain(said.flat_map(|step| &step.lines))
        .map(String::as_str)
        .collect();
    lines.join(" / ")
}

pub fn write(
    path: &Path,
    books: &[Book],
    hymnals: &[Hymnal],
    prayer_books: &[(String, Vec<PrayerGroup>)],
    documents: &[(String, String)],
    echoes: &Echoes,
) -> Result<(), Box<dyn std::error::Error>> {
    if path.exists() {
        fs::remove_file(path)?;
    }
    let mut db = Connection::open(path)?;
    db.execute_batch(schema::SQL)?;
    let tx = db.transaction()?;
    tx.execute(
        "INSERT INTO meta VALUES ('schema', ?1)",
        [schema::VERSION.to_string()],
    )?;
    {
        let mut book = tx.prepare("INSERT INTO books VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)")?;
        let mut verse = tx.prepare("INSERT INTO verses VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)")?;
        let mut search = tx.prepare("INSERT INTO search VALUES (?1, ?2, ?3, ?4)")?;
        for b in books {
            book.execute(params![
                b.id,
                b.order,
                b.testament,
                b.name,
                b.title,
                b.abbrev,
                serde_json::to_string(b.aliases)?,
                b.chapters.len()
            ])?;
            for c in &b.chapters {
                for v in &c.verses {
                    let notes = (!v.notes.is_empty())
                        .then(|| serde_json::to_string(&v.notes))
                        .transpose()?;
                    let breaks = (!v.breaks.is_empty())
                        .then(|| serde_json::to_string(&v.breaks))
                        .transpose()?;
                    verse.execute(params![b.id, c.n, v.n, v.text, v.heading, notes, breaks])?;
                    search.execute(params![
                        "verse",
                        format!("{} {}:{}", b.abbrev, c.n, v.n),
                        format!("{} {}:{}", b.name, c.n, v.n),
                        v.text
                    ])?;
                }
            }
        }
        let mut hymnal = tx.prepare("INSERT INTO hymnals VALUES (?1, ?2, ?3, ?4, ?5)")?;
        let mut hymn =
            tx.prepare("INSERT INTO hymns VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11)")?;
        for (i, h) in hymnals.iter().enumerate() {
            hymnal.execute(params![h.id, i, h.name, h.abbrev, h.paged])?;
            let naming = h.naming();
            for x in &h.hymns {
                let section = x.section.as_ref().map(serde_json::to_string).transpose()?;
                let refrain = x.refrain.as_ref().map(serde_json::to_string).transpose()?;
                hymn.execute(params![
                    h.id,
                    x.number,
                    section,
                    x.title,
                    x.subtitle,
                    x.note,
                    x.first_line,
                    refrain,
                    serde_json::to_string(&x.stanzas)?,
                    x.refrain_first,
                    x.twin
                ])?;
                if x.twin {
                    continue;
                }
                let body: Vec<&str> = x
                    .title
                    .iter()
                    .chain(&x.subtitle)
                    .map(String::as_str)
                    .chain(
                        x.stanzas
                            .iter()
                            .flat_map(|s| s.lines.iter().map(String::as_str)),
                    )
                    .chain(x.refrain.iter().flatten().map(String::as_str))
                    .filter(|line| !line.is_empty())
                    .collect();
                let mark = naming.mark(x.number);
                let places: Vec<String> = [format!("{} {mark}", h.name)]
                    .into_iter()
                    .chain(x.also.iter().cloned())
                    .collect();
                search.execute(params![
                    "hymn",
                    format!("{} {mark}", h.id),
                    format!("{} — {}", places.join(" · "), x.first_line),
                    body.join(" / ")
                ])?;
            }
        }
        let mut doc = tx.prepare("INSERT INTO documents VALUES (?1, ?2)")?;
        for (id, json) in documents {
            doc.execute(params![id, json])?;
        }
        for (church, groups) in prayer_books {
            doc.execute(params![
                prayers::document(church),
                serde_json::to_string(groups)?
            ])?;
            for prayer in groups.iter().flat_map(|group| &group.prayers) {
                search.execute(params![
                    "prayer",
                    prayer.query(church),
                    prayer.title,
                    words(prayer)
                ])?;
            }
        }
        let mut verse =
            tx.prepare("INSERT INTO verse_echoes VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)")?;
        for ((from, to), score) in &echoes.verses {
            verse.execute(params![from.0, from.1, from.2, to.0, to.1, to.2, score])?;
        }
        let mut sung = tx.prepare("INSERT INTO hymn_echoes VALUES (?1, ?2, ?3, ?4, ?5, ?6)")?;
        for ((hymn, verse), score) in &echoes.hymns {
            sung.execute(params![hymn.0, hymn.1, verse.0, verse.1, verse.2, score])?;
        }
        let mut kindred = tx.prepare("INSERT INTO kindred_hymns VALUES (?1, ?2, ?3, ?4, ?5)")?;
        for (hymn, rank, other) in &echoes.kindred {
            kindred.execute(params![hymn.0, hymn.1, rank, other.0, other.1])?;
        }
    }
    tx.commit()?;
    db.execute_batch("INSERT INTO search(search) VALUES ('optimize'); VACUUM;")?;
    Ok(())
}
