//! Coquilles des pages de l’Église, qui désignent un passage qu’aucun livre ne contient.

use fihirana_core::calendar::Date;

struct Misprint {
    on: (i32, u32, u32),
    published: &'static str,
    /// Vide quand rien ne permet de le retrouver.
    meant: &'static str,
}

const MISPRINTS: [Misprint; 11] = [
    Misprint {
        on: (2018, 10, 21),
        published: "Mar 25.31-46",
        meant: "Mat. 25:31-46",
    },
    Misprint {
        on: (2022, 1, 2),
        published: "1 Jao1.55-10",
        meant: "I Jao. 1:5-10",
    },
    Misprint {
        on: (2022, 4, 10),
        published: "Rom 3.31-39",
        meant: "Rom. 8:31-39",
    },
    Misprint {
        on: (2023, 8, 27),
        published: "Mat 920-22",
        meant: "Mat. 9:20-22",
    },
    Misprint {
        on: (2023, 12, 3),
        published: "Asa. 3:44-48",
        meant: "",
    },
    Misprint {
        on: (2024, 4, 7),
        published: "Eksôdôsy 13. 17– 2",
        meant: "Eks. 13:17-22",
    },
    Misprint {
        on: (2025, 6, 15),
        published: "Apo. 1. 18-22",
        meant: "Apo. 1:18-20",
    },
    Misprint {
        on: (2026, 1, 25),
        published: "Asa. 12, 112 - 17",
        meant: "Asa. 12:12-17",
    },
    Misprint {
        on: (2026, 3, 1),
        published: "Fitomaniana 3. 37 45",
        meant: "Fit. 3:37-45",
    },
    Misprint {
        on: (2026, 5, 14),
        published: "Kolosiana 31-4",
        meant: "Kol. 3:1-4",
    },
    Misprint {
        on: (2026, 9, 20),
        published: "2Tesaloniana 3, 6 - 3",
        meant: "II Tes. 3:6-13",
    },
];

fn letters(written: &str) -> impl Iterator<Item = char> {
    written.chars().filter(|c| !c.is_whitespace())
}

pub fn corrected(date: Date, published: &str) -> &str {
    let known = MISPRINTS.iter().find(|misprint| {
        let (year, month, day) = misprint.on;
        date == Date::new(year, month, day) && letters(misprint.published).eq(letters(published))
    });
    known.map_or(published, |misprint| misprint.meant)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_misprint_is_corrected_on_its_day_only() {
        let day = Date::new(2018, 10, 21);
        assert_eq!(corrected(day, " Mar 25. 31-46 "), "Mat. 25:31-46");
        assert_eq!(corrected(day.plus(7), "Mar 25.31-46"), "Mar 25.31-46");
        assert_eq!(corrected(day, "Mar 5.31-46"), "Mar 5.31-46");
    }
}
