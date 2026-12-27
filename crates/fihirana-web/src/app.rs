use crate::commands::{self, Arguments};
use crate::kept::Kept;
use fihirana_core::repository::{RepositoryError, RepositoryResult};
use fihirana_library::{Library, NothingPublished};
use fihirana_parts::{PartsRepository, Shelves, Wanted};
use serde::{Deserialize, Serialize};
use serde_json::{Map, Value};
use std::collections::BTreeSet;
use std::sync::Arc;

pub struct App {
    library: Option<Library>,
    kept: Kept,
    pub(crate) shelves: Arc<Shelves>,
}

#[derive(Deserialize)]
pub struct Question {
    command: String,
    #[serde(default)]
    args: Map<String, Value>,
    /// Morceaux dont il faut se passer.
    #[serde(default)]
    without: BTreeSet<String>,
    now: i64,
}

#[derive(Serialize)]
struct Failure<'a> {
    error: &'a str,
}

fn read(kept: &str) -> RepositoryResult<Kept> {
    Kept::read(kept).map_err(|e| RepositoryError(e.to_string()))
}

fn written(value: &impl Serialize) -> RepositoryResult<String> {
    serde_json::to_string(value).map_err(|e| RepositoryError(e.to_string()))
}

pub(crate) fn failure(error: &RepositoryError) -> String {
    let RepositoryError(error) = error;
    written(&Failure { error }).unwrap_or_default()
}

impl App {
    pub fn open(base: &[u8], kept: &str) -> RepositoryResult<Self> {
        Ok(Self {
            library: None,
            kept: read(kept)?,
            shelves: Arc::new(Shelves::open(base)?),
        })
    }

    /// Une sauvegarde, ou ce qu’un autre onglet vient d’enregistrer.
    pub fn restore(&mut self, kept: &str) -> RepositoryResult<()> {
        self.kept = read(kept)?;
        Ok(())
    }

    pub fn load(&self, part: &str, packed: &[u8]) -> RepositoryResult<()> {
        self.shelves.load(part, packed)
    }

    pub fn written(&self) -> RepositoryResult<String> {
        written(&self.kept.saved())
    }

    /// La réponse, ou les morceaux à apporter avant de reposer la question.
    pub fn ask(&mut self, question: Question) -> String {
        self.shelves.without(question.without);
        self.kept.now.set(question.now);
        let args = Arguments(question.args);
        let answer = commands::answer(self, &question.command, args);
        let changed = self.kept.take_changed();
        answer.map_or_else(
            |error| match self.shelves.wanted() {
                Wanted { needed, useful } if needed.is_empty() && useful.is_empty() => {
                    failure(&error)
                }
                wanted => written(&wanted).unwrap_or_default(),
            },
            |value| format!("{{\"value\":{value},\"changed\":{changed}}}"),
        )
    }

    pub(crate) fn contents(&self) -> PartsRepository {
        PartsRepository::new(self.shelves.clone())
    }

    /// Ouverte à la première question qui en dépend : les textes d’une seule Église suffisent.
    pub(crate) fn opened(
        &mut self,
        church: Option<&str>,
    ) -> RepositoryResult<(&mut Library, &Kept)> {
        let library = match self.library.take() {
            Some(library) => library,
            None => Library::new(
                Box::new(self.contents()),
                Box::new(NothingPublished),
                church,
            )?,
        };
        Ok((self.library.insert(library), &self.kept))
    }
}
