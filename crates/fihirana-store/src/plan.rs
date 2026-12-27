use crate::user::{self, failure};
use fihirana_core::calendar::Date;
use fihirana_core::plan::{Plan, PlanDraft, PlanRepository, PlanStep};
use fihirana_core::repository::RepositoryResult;
use rusqlite::{Connection, OptionalExtension, params};
use std::path::Path;

const CLEAR: &str = "DELETE FROM plan_done; DELETE FROM plans;";

pub struct SqlitePlans {
    pub(crate) db: Connection,
}

impl SqlitePlans {
    pub fn open(path: &Path) -> rusqlite::Result<Self> {
        Ok(Self {
            db: user::open(path)?,
        })
    }
}

fn active(db: &Connection) -> rusqlite::Result<Option<(i64, String, String)>> {
    db.query_row(
        "SELECT id, title, steps FROM plans ORDER BY id DESC LIMIT 1",
        [],
        |r| Ok((r.get(0)?, r.get(1)?, r.get(2)?)),
    )
    .optional()
}

fn done(db: &Connection, plan: i64) -> rusqlite::Result<Vec<(usize, String)>> {
    db.prepare("SELECT step, day FROM plan_done WHERE plan = ?1")?
        .query_map([plan], |r| Ok((r.get(0)?, r.get(1)?)))?
        .collect()
}

pub(crate) fn load(db: &Connection) -> RepositoryResult<Option<Plan>> {
    let Some((id, title, steps)) = active(db).map_err(failure)? else {
        return Ok(None);
    };
    let steps: Vec<PlanStep> = serde_json::from_str(&steps).map_err(failure)?;
    let mut days: Vec<Option<Date>> = vec![None; steps.len()];
    for (step, day) in done(db, id).map_err(failure)? {
        if let Some(slot) = days.get_mut(step) {
            *slot = Some(serde_json::from_str(&day).map_err(failure)?);
        }
    }
    Ok(Some(Plan {
        title,
        steps,
        done: days,
    }))
}

impl PlanRepository for SqlitePlans {
    fn plan(&self) -> RepositoryResult<Option<Plan>> {
        load(&self.db)
    }

    fn start(&self, draft: &PlanDraft, day: Date) -> RepositoryResult<()> {
        let steps = serde_json::to_string(&draft.steps).map_err(failure)?;
        let day = serde_json::to_string(&day).map_err(failure)?;
        let change = self.db.unchecked_transaction().map_err(failure)?;
        change.execute_batch(CLEAR).map_err(failure)?;
        change
            .execute(
                "INSERT INTO plans (title, started, steps) VALUES (?1, ?2, ?3)",
                params![draft.title, day, steps],
            )
            .map_err(failure)?;
        change.commit().map_err(failure)
    }

    fn mark(&self, step: usize, done: Option<Date>) -> RepositoryResult<()> {
        let Some((id, ..)) = active(&self.db).map_err(failure)? else {
            return Ok(());
        };
        match done {
            Some(day) => {
                let day = serde_json::to_string(&day).map_err(failure)?;
                self.db.execute(
                    "INSERT OR IGNORE INTO plan_done (plan, step, day) VALUES (?1, ?2, ?3)",
                    params![id, step, day],
                )
            }
            None => self.db.execute(
                "DELETE FROM plan_done WHERE plan = ?1 AND step = ?2",
                params![id, step],
            ),
        }
        .map(drop)
        .map_err(failure)
    }

    fn stop(&self) -> RepositoryResult<()> {
        let change = self.db.unchecked_transaction().map_err(failure)?;
        change.execute_batch(CLEAR).map_err(failure)?;
        change.commit().map_err(failure)
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_what_every_plan_keeps() {
        fihirana_contract::plan(|| SqlitePlans {
            db: user::prepared(Connection::open_in_memory().unwrap()).unwrap(),
        });
    }
}
