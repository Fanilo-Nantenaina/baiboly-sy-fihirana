//! Recherche par débuts de mots dans l’index FTS5.

use crate::sqlite::SqliteRepository;
use fihirana_core::model::{Hit, HitGroup, Kind, Page};
use fihirana_core::naming::COMMON;
use fihirana_core::sought::{Sought, Words, open_hymn};
use rusqlite::{Row, params};

/// Un résultat vient de la Baiboly, d’un recueil ou d’une Église proposés, dont le nom ouvre sa cible.
const SHOWN: &str =
    "(kind = 'verse' OR substr(target, 1, instr(target, ' ') - 1) IN (SELECT id FROM shown))";
const ANYWHERE: &str = "TRUE";

const HIT: &str = "target, label, snippet(search, 3, char(2), char(3), '…', 14)";

fn hit(r: &Row<'_>, opening: bool) -> rusqlite::Result<Hit> {
    Ok(Hit {
        target: r.get(0)?,
        label: r.get(1)?,
        snippet: r.get(2)?,
        opening,
    })
}

/// Tous les mots, chacun sous une de ses formes, dans la langue de FTS5 ; rien si un mot ne se lit nulle part.
fn matching(words: &Words) -> Option<String> {
    let either = |forms: &Vec<String>| {
        let starts: Vec<String> = forms.iter().map(|t| format!("\"{t}\"*")).collect();
        (!starts.is_empty()).then(|| format!("({})", starts.join(" OR ")))
    };
    let words: Option<Vec<String>> = words.iter().map(either).collect();
    Some(words?.join(" AND "))
}

impl SqliteRepository {
    /// L’index suit l’ordre des livres.
    fn load_page(
        &self,
        words: &Words,
        kind: &str,
        within: &str,
        Page { from, limit }: Page,
    ) -> rusqlite::Result<HitGroup> {
        let Some(terms) = matching(words) else {
            return Ok(HitGroup::default());
        };
        let found = format!("FROM search WHERE search MATCH ?1 AND kind = ?2 AND {within}");
        let total = self.db.query_row(
            &format!("SELECT COUNT(*) {found}"),
            params![terms, kind],
            |r| r.get(0),
        )?;
        let hits = self
            .db
            .prepare(&format!(
                "SELECT {HIT} {found} ORDER BY rowid LIMIT ?3 OFFSET ?4"
            ))?
            .query_map(params![terms, kind, limit, from], |r| hit(r, false))?
            .collect::<Result<_, _>>()?;
        Ok(HitGroup { total, hits })
    }

    /// D’abord les chants qui s’ouvrent sur ces mots. Le recueil commun peut garder un nom que les autres ne
    /// montrent pas.
    fn load_hymns(&self, sought: &Sought, page: Page) -> rusqlite::Result<HitGroup> {
        let in_common = if self.name.is_sung_in(COMMON) {
            &sought.said
        } else {
            &sought.printed
        };
        let mut found = Vec::new();
        for (words, is_common) in [(in_common, "TRUE"), (&sought.said, "FALSE")] {
            let Some(terms) = matching(words) else {
                continue;
            };
            let mut rows = self.db.prepare(&format!(
                "SELECT rowid, label, body FROM search
                     WHERE search MATCH ?1 AND kind = 'hymn' AND {SHOWN}
                     AND (target LIKE '{COMMON} %') = {is_common}"
            ))?;
            let rows = rows.query_map([&terms], |r| {
                let (label, body): (String, String) = (r.get(1)?, r.get(2)?);
                let first_line = label.split_once(" — ").map_or("", |(_, line)| line);
                let later = !open_hymn(words, first_line, &body);
                Ok((later, r.get::<_, i64>(0)?, terms.clone()))
            })?;
            for row in rows {
                found.push(row?);
            }
        }
        found.sort();
        let total = found.len() as u32;
        let mut shown = self.db.prepare(&format!(
            "SELECT {HIT} FROM search WHERE search MATCH ?1 AND rowid = ?2"
        ))?;
        let hits = found
            .iter()
            .skip(page.from as usize)
            .take(page.limit as usize)
            .map(|(later, row, terms)| shown.query_row(params![terms, row], |r| hit(r, !later)))
            .collect::<Result<_, _>>()?;
        Ok(HitGroup { total, hits })
    }

    pub(crate) fn load_hits(
        &self,
        query: &str,
        kind: Kind,
        page: Page,
    ) -> rusqlite::Result<HitGroup> {
        let sought = Sought::new(query, self.name);
        if sought.is_empty() {
            return Ok(HitGroup::default());
        }
        match kind {
            Kind::Hymns => self.load_hymns(&sought, page),
            Kind::Prayers => {
                let own = self.load_page(&sought.said, "prayer", SHOWN, page)?;
                if own.total > 0 {
                    return Ok(own);
                }
                self.load_page(&sought.said, "prayer", ANYWHERE, page)
            }
            Kind::Verses if self.name.is_read_in_the_bible() => {
                self.load_page(&sought.said, "verse", SHOWN, page)
            }
            Kind::Verses => self.load_page(&sought.printed, "verse", SHOWN, page),
        }
    }
}
