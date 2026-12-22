use crate::bible::model::Book;
use crate::hymns::model::Hymnal;
use fihirana_store::schema;
use rusqlite::{Connection, params};
use std::fs;
use std::path::Path;

pub fn write(
    path: &Path,
    books: &[Book],
    hymnals: &[Hymnal],
    documents: &[(&str, String)],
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
        let mut hymnal = tx.prepare("INSERT INTO hymnals VALUES (?1, ?2, ?3, ?4)")?;
        let mut hymn =
            tx.prepare("INSERT INTO hymns VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9)")?;
        for (i, h) in hymnals.iter().enumerate() {
            hymnal.execute(params![h.id, i, h.name, h.abbrev])?;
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
                    serde_json::to_string(&x.stanzas)?
                ])?;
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
                search.execute(params![
                    "hymn",
                    format!("{} {}", h.id, x.number),
                    format!("{} {} — {}", h.name, x.number, x.first_line),
                    body.join(" / ")
                ])?;
            }
        }
        let mut doc = tx.prepare("INSERT INTO documents VALUES (?1, ?2)")?;
        for (id, json) in documents {
            doc.execute(params![id, json])?;
        }
    }
    tx.commit()?;
    db.execute_batch("INSERT INTO search(search) VALUES ('optimize'); VACUUM;")?;
    Ok(())
}
