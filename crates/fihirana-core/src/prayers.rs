//! Prières, confessions de foi et engagements que chaque Église dit par cœur.

use crate::liturgy::{Step, Voice};
use crate::model::Answer;
use crate::query::Reply;
use crate::repository::{ContentRepository, RepositoryResult};
use crate::shelf::Entry;
use crate::text::searchable;
use serde::{Deserialize, Serialize};

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct Prayer {
    pub id: String,
    pub title: String,
    /// « Apostolika », « Mat. 6:9-13 ».
    #[serde(default, skip_serializing_if = "Option::is_none")]
    pub subtitle: Option<String>,
    pub steps: Vec<Step>,
}

#[derive(Serialize, Deserialize, Clone, Default, Debug, PartialEq)]
pub struct PrayerGroup {
    pub title: String,
    pub prayers: Vec<Prayer>,
}

/// Prière ouverte, dans le livre de son Église.
#[derive(Serialize, Clone, Debug, PartialEq)]
pub struct ReadPrayer {
    pub church: String,
    pub group: String,
    #[serde(flatten)]
    pub prayer: Prayer,
}

pub fn document(church: &str) -> String {
    format!("vavaka/{church}")
}

impl Prayer {
    pub fn query(&self, church: &str) -> String {
        format!("{church} {}", self.id)
    }

    fn said(&self) -> impl Iterator<Item = &String> {
        let said = self.steps.iter().filter(|step| step.voice != Voice::Rubric);
        said.flat_map(|step| &step.lines)
    }

    fn first_line(&self) -> Option<&String> {
        self.said().next()
    }

    /// Titres et paroles, sans les indications.
    pub fn searchable(&self) -> String {
        let titles = [&self.title].into_iter().chain(&self.subtitle);
        searchable(titles.chain(self.said()))
    }

    pub fn entry(&self, church: &str) -> Entry {
        Entry {
            query: self.query(church),
            label: self.title.clone(),
            detail: self.first_line().cloned(),
        }
    }
}

/// L’Église et le nom de la prière.
fn church_and_id(input: &str) -> Option<(&str, &str)> {
    let (church, id) = input.split_once(' ')?;
    (!church.is_empty() && !id.contains(' ')).then_some((church, id))
}

/// « fjkm apostolika » ; toute autre saisie n’est pas une prière.
pub fn reply(store: &dyn ContentRepository, input: &str) -> RepositoryResult<Option<Reply>> {
    let Some((church, id)) = church_and_id(input) else {
        return Ok(None);
    };
    let groups = store.prayers(church)?;
    let all: Vec<(&str, &Prayer)> = groups
        .iter()
        .flat_map(|group| group.prayers.iter().map(|p| (group.title.as_str(), p)))
        .collect();
    let Some(at) = all.iter().position(|(_, prayer)| prayer.id == id) else {
        return Ok(None);
    };
    let entry = |at: usize| all.get(at).map(|(_, prayer)| prayer.entry(church));
    let (group, prayer) = all[at];
    Ok(Some(Reply {
        entry: entry(at),
        previous: at.checked_sub(1).and_then(entry),
        next: entry(at + 1),
        answer: Answer::Prayer(Box::new(ReadPrayer {
            church: church.into(),
            group: group.into(),
            prayer: prayer.clone(),
        })),
    }))
}
