use fihirana_core::repository::{ContentRepository, RepositoryError, RepositoryResult};
use serde::de::DeserializeOwned;

pub fn parse<T: DeserializeOwned>(json: &str) -> RepositoryResult<T> {
    serde_json::from_str(json).map_err(|e| RepositoryError(e.to_string()))
}

pub fn read<T: DeserializeOwned>(
    contents: &(impl ContentRepository + ?Sized),
    id: &str,
) -> RepositoryResult<T> {
    let json = contents
        .document(id)?
        .ok_or_else(|| RepositoryError(format!("document absent : {id}")))?;
    parse(&json)
}
