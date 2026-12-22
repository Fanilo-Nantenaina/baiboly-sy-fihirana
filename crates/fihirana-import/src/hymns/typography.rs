use regex::Regex;
use std::sync::LazyLock;

static REPEAT_MARK: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"[ \t]*[:;],[:;][ \t]*").expect("regex valide"));
static SPACE_BEFORE: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(\p{L})[ \t]+([,.])([ \t]|$)").expect("regex valide"));
static SPACE_AFTER_COMMA: LazyLock<Regex> =
    LazyLock::new(|| Regex::new(r"(\p{L})[ \t]*,(\p{L})").expect("regex valide"));

pub fn repair_repeat_marks(line: &str) -> Option<String> {
    let damaged = REPEAT_MARK
        .find_iter(line)
        .any(|m| m.as_str().trim() != ":,:");
    damaged.then(|| REPEAT_MARK.replace_all(line, " :,: ").trim().to_owned())
}

pub fn repair_comma_spacing(line: &str) -> Option<String> {
    let tight = SPACE_BEFORE.replace_all(line, "$1$2$3");
    let spaced = SPACE_AFTER_COMMA.replace_all(&tight, "$1, $2");
    (spaced != line).then(|| spaced.into_owned())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn repeat_marks() {
        assert_eq!(
            repair_repeat_marks(";,: Hobio").as_deref(),
            Some(":,: Hobio")
        );
        assert_eq!(
            repair_repeat_marks("Fa io.:,;").as_deref(),
            Some("Fa io. :,:")
        );
        assert_eq!(repair_repeat_marks(":,: Raiso :,:"), None);
    }

    #[test]
    fn commas_and_full_stops() {
        assert_eq!(
            repair_comma_spacing("Kristy ,Tompo").as_deref(),
            Some("Kristy, Tompo")
        );
        assert_eq!(
            repair_comma_spacing("Tompo , mamonje").as_deref(),
            Some("Tompo, mamonje")
        );
        assert_eq!(repair_comma_spacing("Aminao .").as_deref(), Some("Aminao."));
        assert_eq!(repair_comma_spacing("Paradisa ..sns."), None);
        assert_eq!(repair_comma_spacing("Tsahiviko, :,:"), None);
    }
}
