use crate::sqlite::{SqliteRepository, failure, verse_bounds};
use fihirana_core::echoes::{Echo, EchoRepository, HymnId};
use fihirana_core::reference::Range;
use fihirana_core::repository::RepositoryResult;
use rusqlite::{Params, Row, params};

fn echo(r: &Row<'_>) -> rusqlite::Result<Echo> {
    Ok(Echo {
        book: r.get(0)?,
        chapter: r.get(1)?,
        n: r.get(2)?,
        score: r.get(3)?,
    })
}

fn hymn(r: &Row<'_>) -> rusqlite::Result<HymnId> {
    Ok((r.get(0)?, r.get(1)?))
}

impl SqliteRepository {
    fn rows<T>(
        &self,
        sql: &str,
        params: impl Params,
        read: impl FnMut(&Row<'_>) -> rusqlite::Result<T>,
    ) -> RepositoryResult<Vec<T>> {
        self.db
            .prepare_cached(sql)
            .and_then(|mut statement| statement.query_map(params, read)?.collect())
            .map_err(failure)
    }
}

impl EchoRepository for SqliteRepository {
    fn echoes_of(&self, range: &Range) -> RepositoryResult<Vec<Echo>> {
        let (from, to) = verse_bounds(range);
        self.rows(
            "SELECT to_book, to_chapter, to_verse, score FROM verse_echoes
             WHERE book = ?1 AND chapter * 1000 + verse BETWEEN ?2 AND ?3",
            params![range.book, from, to],
            echo,
        )
    }

    fn verses_sung(&self, hymnal: &str, number: u32) -> RepositoryResult<Vec<Echo>> {
        self.rows(
            "SELECT book, chapter, verse, score FROM hymn_echoes WHERE hymnal = ?1 AND number = ?2",
            params![hymnal, number],
            echo,
        )
    }

    fn hymns_singing(&self, range: &Range) -> RepositoryResult<Vec<HymnId>> {
        let (from, to) = verse_bounds(range);
        self.rows(
            "SELECT hymnal, number FROM hymn_echoes JOIN hymns USING (hymnal, number)
             WHERE book = ?1 AND chapter * 1000 + verse BETWEEN ?2 AND ?3
             AND twin = 0 AND hymnal IN (SELECT id FROM shown)
             GROUP BY hymnal, number ORDER BY SUM(score) DESC",
            params![range.book, from, to],
            hymn,
        )
    }

    fn kindred_hymns(&self, hymnal: &str, number: u32) -> RepositoryResult<Vec<HymnId>> {
        self.rows(
            "SELECT to_hymnal, to_number FROM kindred_hymns
             WHERE hymnal = ?1 AND number = ?2 ORDER BY rank",
            params![hymnal, number],
            hymn,
        )
    }
}
