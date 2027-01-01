use fihirana_core::calendar::Date;
use fihirana_core::text::fold;

const MONTHS: [&str; 12] = [
    "janoary",
    "febroary",
    "martsa",
    "aprily",
    "mey",
    "jona",
    "jolay",
    "aogositra",
    "septambra",
    "oktobra",
    "novambra",
    "desambra",
];

/// « Alahady, faha 29 Novambra 2026 »
pub fn date(written: &str) -> Option<Date> {
    let folded = fold(written);
    let mut words = folded.split(' ').rev();
    let year = words.next()?.parse().ok()?;
    let month = words.next()?;
    let month = MONTHS.iter().position(|name| *name == month)? as u32 + 1;
    let day = words.next()?.parse().ok()?;
    Some(Date::new(year, month, day))
}
