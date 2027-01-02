use crate::parts::Contents;
use fihirana_core::prayers;
use fihirana_core::text::searchable;
use fihirana_store::schema;
use rusqlite::{Connection, params};
use std::fs;
use std::path::Path;

pub fn write(path: &Path, contents: &Contents) -> Result<(), Box<dyn std::error::Error>> {
    let Contents {
        books,
        families,
        prayer_books,
        documents,
        echoes,
    } = contents;
    let fresh = path.with_extension("neuf");
    if fresh.exists() {
        fs::remove_file(&fresh)?;
    }
    let mut db = Connection::open(&fresh)?;
    db.execute_batch(schema::SQL)?;
    let tx = db.transaction()?;
    {
        let mut book = tx.prepare("INSERT INTO books VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8)")?;
        let mut verse = tx.prepare("INSERT INTO verses VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7)")?;
        let mut search = tx.prepare("INSERT INTO search VALUES (?1, ?2, ?3, ?4)")?;
        for b in *books {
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
        let mut hymn = tx.prepare(
            "INSERT INTO hymns VALUES (?1, ?2, ?3, ?4, ?5, ?6, ?7, ?8, ?9, ?10, ?11, ?12)",
        )?;
        for (i, h) in families.iter().flat_map(|family| family.0).enumerate() {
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
                    x.author,
                    x.first_line,
                    refrain,
                    serde_json::to_string(&x.stanzas)?,
                    x.refrain_first,
                    x.twin
                ])?;
                if x.twin {
                    continue;
                }
                let titles = x.title.iter().chain(&x.subtitle);
                let lines = x.stanzas.iter().flat_map(|s| &s.lines);
                let body = searchable(titles.chain(lines).chain(x.refrain.iter().flatten()));
                let mark = naming.mark(x.number);
                let places: Vec<String> = [format!("{} {mark}", h.name)]
                    .into_iter()
                    .chain(x.also.iter().cloned())
                    .collect();
                search.execute(params![
                    "hymn",
                    format!("{} {mark}", h.id),
                    format!("{} — {}", places.join(" · "), x.first_line),
                    body
                ])?;
            }
        }
        let mut doc = tx.prepare("INSERT INTO documents VALUES (?1, ?2)")?;
        for (id, json) in *documents {
            doc.execute(params![id, json])?;
        }
        // À égalité, la recherche suit cet ordre : celui des morceaux du site
        let mut prayer_books: Vec<_> = prayer_books.iter().collect();
        prayer_books.sort_by_key(|(church, _)| church);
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
                    prayer.searchable()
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
    db.close().map_err(|(_, e)| e)?;
    fs::rename(fresh, path)?;
    Ok(())
}
