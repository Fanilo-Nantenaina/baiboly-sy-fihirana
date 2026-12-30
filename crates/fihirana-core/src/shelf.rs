use crate::query;
use crate::repository::{ContentRepository, RepositoryResult};
use serde::{Deserialize, Serialize};
use std::cell::RefCell;
use std::collections::HashMap;

/// Tout ce que la barre unique sait rouvrir : `query` est une saisie valide.
#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Entry {
    pub query: String,
    pub label: String,
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub detail: Option<String>,
}

#[derive(Serialize, Deserialize, Clone, Debug, PartialEq)]
pub struct Collection {
    pub id: i64,
    pub name: String,
    pub entries: Vec<Entry>,
}

#[derive(Serialize, Clone, Default, Debug, PartialEq)]
pub struct Shelf {
    pub favorites: Vec<Entry>,
    pub history: Vec<Entry>,
    pub collections: Vec<Collection>,
}

/// Premiers mots déjà lus : les textes ne changent pas tant que l’app est ouverte.
#[derive(Default)]
pub struct Openings(RefCell<HashMap<String, String>>);

impl Openings {
    fn of(&self, query: &str, read: impl Fn() -> Option<String>) -> Option<String> {
        if let Some(known) = self.0.borrow().get(query) {
            return Some(known.clone());
        }
        let opening = read()?;
        self.0.borrow_mut().insert(query.into(), opening.clone());
        Some(opening)
    }

    /// L’aperçu gardé avec une entrée suit les corrections faites depuis au contenu ; il reste tel quel
    /// si son texte ne se lit pas.
    pub fn renewed(
        &self,
        store: &dyn ContentRepository,
        default_hymnal: &str,
        mut shelf: Shelf,
    ) -> RepositoryResult<Shelf> {
        let hymnals = store.hymnals()?;
        let listed = shelf.collections.iter_mut().map(|c| &mut c.entries);
        let kept = [&mut shelf.favorites, &mut shelf.history];
        for Entry { query, detail, .. } in kept.into_iter().chain(listed).flatten() {
            let read = || {
                let opening = query::opening(store, &hymnals, default_hymnal, query);
                opening.ok().flatten()
            };
            if detail.is_some()
                && let Some(opening) = self.of(query, read)
            {
                *detail = Some(opening);
            }
        }
        Ok(shelf)
    }
}

pub trait ShelfRepository {
    fn shelf(&self) -> RepositoryResult<Shelf>;
    fn set_favorite(&self, entry: &Entry, favorite: bool) -> RepositoryResult<()>;
    fn record(&self, entry: &Entry) -> RepositoryResult<()>;
    fn clear_history(&self) -> RepositoryResult<()>;
    fn create_collection(&self, name: &str, entries: &[Entry]) -> RepositoryResult<i64>;
    fn save_collection(&self, collection: &Collection) -> RepositoryResult<()>;
    fn delete_collection(&self, id: i64) -> RepositoryResult<()>;
}
