use crate::model::Answer;
use crate::reference;
use crate::repository::{ContentRepository, RepositoryResult};
use crate::text::fold;

const DEFAULT_HYMNAL: &str = "ffpm";

fn hymnal_for(prefix: &str, hymnals: &[(String, String)]) -> Option<String> {
    let p = fold(prefix);
    hymnals
        .iter()
        .find(|(id, name)| {
            *id == p
                || fold(name)
                    .split(' ')
                    .any(|w| w.starts_with(&p) && w != "fihirana")
        })
        .map(|(id, _)| id.clone())
}

fn hymn_request(input: &str, hymnals: &[(String, String)]) -> Option<(String, u32)> {
    let digits = input.trim_start_matches(|c: char| !c.is_ascii_digit());
    let number: u32 = digits.trim().parse().ok()?;
    let prefix = input[..input.len() - digits.len()].trim();
    if prefix.is_empty() {
        return Some((DEFAULT_HYMNAL.to_owned(), number));
    }
    Some((hymnal_for(prefix, hymnals)?, number))
}

pub fn answer(store: &dyn ContentRepository, input: &str) -> RepositoryResult<Answer> {
    let input = input.trim();
    if input.is_empty() {
        return Ok(Answer::Nothing);
    }
    let hymnals = store.hymnals()?;
    if let Some((hymnal, number)) = hymn_request(input, &hymnals)
        && let Some(hymn) = store.hymn(&hymnal, number)?
    {
        return Ok(Answer::Hymn(hymn));
    }
    if let Some(ranges) = reference::parse(input, store.book_index()) {
        let passages: Vec<_> = ranges
            .iter()
            .map(|r| store.passage(r))
            .collect::<Result<Vec<_>, _>>()?;
        let passages: Vec<_> = passages.into_iter().flatten().collect();
        if !passages.is_empty() {
            return Ok(Answer::Passages(passages));
        }
    }
    Ok(Answer::Search(store.search(input, 60)?))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn hymnals() -> Vec<(String, String)> {
        vec![
            ("ffpm".into(), "Fihirana FFPM".into()),
            ("fanampiny".into(), "Fihirana Fanampiny".into()),
            ("antema".into(), "Antema".into()),
        ]
    }

    #[test]
    fn hymn_requests() {
        let h = hymnals();
        assert_eq!(hymn_request("452", &h), Some(("ffpm".into(), 452)));
        assert_eq!(hymn_request("fan 12", &h), Some(("fanampiny".into(), 12)));
        assert_eq!(hymn_request("a3", &h), Some(("antema".into(), 3)));
        assert_eq!(hymn_request("Sal 23", &h), None);
        assert_eq!(hymn_request("Jao 3:16", &h), None);
    }
}
