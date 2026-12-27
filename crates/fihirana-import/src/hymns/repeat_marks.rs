use regex::Regex;
use std::sync::LazyLock;

static REPEAT_MARK: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"[ \t]*[:;],[:;][ \t]*").expect("regex valide"));
pub fn repaired(line: &str) -> Option<String> {
    let damaged = REPEAT_MARK
        .find_iter(line)
        .any(|m| m.as_str().trim() != ":,:");
    damaged.then(|| REPEAT_MARK.replace_all(line, " :,: ").trim().to_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn repeat_marks() {
        assert_eq!(repaired(";,: Hobio").as_deref(), Some(":,: Hobio"));
        assert_eq!(repaired("Fa io.:,;").as_deref(), Some("Fa io. :,:"));
        assert_eq!(repaired(":,: Raiso :,:"), None);
    }
}
