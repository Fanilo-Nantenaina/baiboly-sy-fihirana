//! Recherche par débuts de mots dans l’index FTS5.

use crate::sqlite::SqliteRepository;
use fihirana_core::model::{Hit, HitGroup, SearchResults};
use fihirana_core::naming::COMMON;
use fihirana_core::sought::{Sought, Words};
use rusqlite::params;

/// Un résultat vient de la Baiboly, d’un recueil ou d’une Église proposés, dont le nom ouvre sa cible.
const SHOWN: &str =
    "(kind = 'verse' OR substr(target, 1, instr(target, ' ') - 1) IN (SELECT id FROM shown))";
const ANYWHERE: &str = "TRUE";

/// Des résultats et leur rang, le plus petit d’abord.
#[derive(Default)]
struct Ranked {
    total: u32,
    hits: Vec<(f64, Hit)>,
}

impl Ranked {
    fn with(mut self, other: Self, limit: u32) -> Self {
        self.total += other.total;
        self.hits.extend(other.hits);
        self.hits.sort_by(|(a, _), (b, _)| a.total_cmp(b));
        self.hits.truncate(limit as usize);
        self
    }
}

impl From<Ranked> for HitGroup {
    fn from(Ranked { total, hits }: Ranked) -> Self {
        let hits = hits.into_iter().map(|(_, hit)| hit).collect();
        Self { total, hits }
    }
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
    fn load_hits(
        &self,
        words: &Words,
        kind: &str,
        within: &str,
        limit: u32,
    ) -> rusqlite::Result<Ranked> {
        let Some(terms) = matching(words) else {
            return Ok(Ranked::default());
        };
        let total = self.db.query_row(
            &format!(
                "SELECT COUNT(*) FROM search WHERE search MATCH ?1 AND kind = ?2 AND {within}"
            ),
            params![terms, kind],
            |r| r.get(0),
        )?;
        let hits = self
            .db
            .prepare(&format!(
                "SELECT target, label, snippet(search, 3, char(2), char(3), '…', 14), rank
                     FROM search WHERE search MATCH ?1 AND kind = ?2 AND {within}
                     ORDER BY rank LIMIT ?3"
            ))?
            .query_map(params![terms, kind, limit], |r| {
                let hit = Hit {
                    target: r.get(0)?,
                    label: r.get(1)?,
                    snippet: r.get(2)?,
                };
                Ok((r.get(3)?, hit))
            })?
            .collect::<Result<Vec<_>, _>>()?;
        Ok(Ranked { total, hits })
    }

    /// Le recueil commun peut garder un nom que les autres ne montrent pas.
    fn load_hymns(&self, sought: &Sought, limit: u32) -> rusqlite::Result<Ranked> {
        if self.name.is_sung_in(COMMON) || sought.printed == sought.said {
            return self.load_hits(&sought.said, "hymn", SHOWN, limit);
        }
        let of_common = format!("target LIKE '{COMMON} %'");
        let common = format!("{SHOWN} AND {of_common}");
        let others = format!("{SHOWN} AND NOT {of_common}");
        let common = self.load_hits(&sought.printed, "hymn", &common, limit)?;
        let others = self.load_hits(&sought.said, "hymn", &others, limit)?;
        Ok(common.with(others, limit))
    }

    pub(crate) fn load_search(&self, query: &str, limit: u32) -> rusqlite::Result<SearchResults> {
        let sought = Sought::new(query, self.name);
        if sought.is_empty() {
            return Ok(SearchResults::default());
        }
        let mut prayers = self.load_hits(&sought.said, "prayer", SHOWN, limit)?;
        if prayers.total == 0 {
            prayers = self.load_hits(&sought.said, "prayer", ANYWHERE, limit)?;
        }
        let in_bible = if self.name.is_read_in_the_bible() {
            &sought.said
        } else {
            &sought.printed
        };
        Ok(SearchResults {
            hymns: self.load_hymns(&sought, limit)?.into(),
            prayers: prayers.into(),
            verses: self.load_hits(in_bible, "verse", SHOWN, limit)?.into(),
        })
    }
}
