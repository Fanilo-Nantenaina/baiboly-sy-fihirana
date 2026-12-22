use crate::moments::MomentHymns;
use serde::{Deserialize, Serialize};

pub const DOCUMENT: &str = "profiles";

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Profile {
    pub id: String,
    pub name: String,
    pub hymnal: String,
    pub lectionary: String,
    pub liturgy: String,
    #[serde(default)]
    pub moments: Vec<MomentHymns>,
}
