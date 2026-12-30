//! Chants dont la numérisation a mêlé les strophes, avec l’ordre du livre en numéros de la source.

use super::model::Stanza;

const ORDERS: &[(&str, u32, &[u32])] = &[
    ("ffpm", 230, &[1, 3, 2]),
    ("ffpm", 300, &[1, 3, 4, 2, 5, 6]),
    ("ffpm", 315, &[1, 2, 4, 3, 5]),
];

/// Faux si l’ordre connu ne désigne pas exactement les strophes du chant.
fn reorder(stanzas: &mut [Stanza], order: &[u32]) -> bool {
    let mut known: Vec<u32> = stanzas.iter().map(|stanza| stanza.n).collect();
    let mut expected = order.to_vec();
    known.sort_unstable();
    expected.sort_unstable();
    if known != expected {
        return false;
    }
    stanzas.sort_by_key(|stanza| order.iter().position(|n| *n == stanza.n));
    for (n, stanza) in (1..).zip(stanzas) {
        stanza.n = n;
    }
    true
}

pub fn reordered(hymnal: &str) -> impl Iterator<Item = u32> {
    let orders = ORDERS.iter().filter(move |(id, ..)| *id == hymnal);
    orders.map(|(_, number, _)| *number)
}

pub fn restore(hymnal: &str, number: u32, stanzas: &mut [Stanza]) -> Option<bool> {
    let (.., order) = ORDERS
        .iter()
        .find(|(id, n, _)| (*id, *n) == (hymnal, number))?;
    Some(reorder(stanzas, order))
}

#[cfg(test)]
mod tests {
    use super::*;

    fn stanzas(numbers: &[u32]) -> Vec<Stanza> {
        numbers
            .iter()
            .map(|&n| Stanza {
                n,
                heading: None,
                lines: vec![format!("andininy {n}")],
                refrain_after: false,
            })
            .collect()
    }

    #[test]
    fn stanzas_take_the_order_and_the_numbers_of_the_book() {
        let mut hymn = stanzas(&[1, 2, 3, 4, 5]);
        assert_eq!(restore("ffpm", 315, &mut hymn), Some(true));
        let read: Vec<(u32, &str)> = hymn.iter().map(|s| (s.n, s.lines[0].as_str())).collect();
        assert_eq!(
            read,
            [
                (1, "andininy 1"),
                (2, "andininy 2"),
                (3, "andininy 4"),
                (4, "andininy 3"),
                (5, "andininy 5"),
            ]
        );
    }

    #[test]
    fn an_order_that_no_longer_fits_changes_nothing() {
        let mut hymn = stanzas(&[1, 2, 3]);
        assert_eq!(restore("ffpm", 315, &mut hymn), Some(false));
        assert_eq!(hymn, stanzas(&[1, 2, 3]));
        assert_eq!(restore("ffpm", 1, &mut hymn), None);
    }
}
