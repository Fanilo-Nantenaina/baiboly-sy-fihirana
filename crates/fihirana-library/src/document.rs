use fihirana_core::failure::Failure;
use fihirana_core::repository::{ContentRepository, RepositoryResult};
use serde::de::DeserializeOwned;

pub fn parse<T: DeserializeOwned>(json: &str) -> RepositoryResult<T> {
    serde_json::from_str(json).map_err(Failure::content)
}

pub fn read<T: DeserializeOwned>(
    contents: &(impl ContentRepository + ?Sized),
    id: &str,
) -> RepositoryResult<T> {
    let json = contents
        .document(id)?
        .ok_or_else(|| Failure::content(format!("document absent : {id}")))?;
    parse(&json)
}
