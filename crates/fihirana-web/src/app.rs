use crate::commands::{self, Arguments};
use crate::kept::Kept;
use fihirana_core::failure::Failure;
use fihirana_core::repository::RepositoryResult;
use fihirana_library::{Library, NothingPublished};
use fihirana_parts::{BASE, PartsRepository, Shelves, Wanted};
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
struct Refusal<'a> {
    error: &'a Failure,
}

fn written(value: &impl Serialize) -> RepositoryResult<String> {
    serde_json::to_string(value).map_err(Failure::content)
}

pub(crate) fn refusal(error: &Failure) -> String {
    written(&Refusal { error }).unwrap_or_default()
}

/// Un texte abîmé, ou d’une autre version, se télécharge de nouveau.
fn opened(name: &str, closed: &[u8]) -> RepositoryResult<Vec<u8>> {
    fihirana_seal::open(name, closed)
        .ok_or_else(|| Failure::content(format!("morceau fermé : {name}")))
}

impl App {
    pub fn open(base: &[u8]) -> RepositoryResult<Self> {
        Ok(Self {
            library: None,
            kept: Kept::read("{}")?,
            shelves: Arc::new(Shelves::open(&opened(BASE, base)?)?),
        })
    }

    /// Ce qui est enregistré sur l’appareil, ou une sauvegarde.
    pub fn restore(&mut self, kept: &str) -> RepositoryResult<()> {
        self.kept = Kept::read(kept)?;
        Ok(())
    }

    pub fn load(&self, part: &str, closed: &[u8]) -> RepositoryResult<()> {
        self.shelves.load(part, &opened(part, closed)?)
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
                    refusal(&error)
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
