use crate::query;
use crate::repository::{ContentRepository, RepositoryResult};
use serde::{Deserialize, Serialize};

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

/// L’aperçu gardé avec une entrée suit les corrections faites depuis au contenu ; il reste tel quel si
/// son texte ne se lit pas.
pub fn renewed(
    store: &dyn ContentRepository,
    default_hymnal: &str,
    mut shelf: Shelf,
) -> RepositoryResult<Shelf> {
    let hymnals = store.hymnals()?;
    let listed = shelf.collections.iter_mut().map(|c| &mut c.entries);
    let kept = [&mut shelf.favorites, &mut shelf.history];
    for entry in kept.into_iter().chain(listed).flatten() {
        if entry.detail.is_some()
            && let Ok(Some(opening)) = query::opening(store, &hymnals, default_hymnal, &entry.query)
        {
            entry.detail = Some(opening);
        }
    }
    Ok(shelf)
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
