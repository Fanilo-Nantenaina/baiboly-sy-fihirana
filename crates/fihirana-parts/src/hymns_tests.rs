use super::*;

fn stanza(n: u32, refrain_after: bool) -> Stanza {
    Stanza {
        n,
        heading: None,
        lines: vec![format!("Andininy {n}"), "Haleloia".into()],
        refrain_after,
    }
}

fn hymn(number: u32, stanzas: Vec<Stanza>, refrain: Option<Vec<String>>) -> HymnText {
    HymnText {
        number,
        section: None,
        title: None,
        subtitle: None,
        note: None,
        author: None,
        first_line: None,
        refrain_first: false,
        copy_of: None,
        also: vec![],
        words: Some(Words { stanzas, refrain }),
    }
}

#[test]
fn hymns_come_back_whole() {
    let section = |title: Option<&str>| {
        Some(Section {
            part: "FIDERANA".into(),
            title: title.map(str::to_owned),
        })
    };
    let refrain = Some(vec!["Fiderana".to_owned()]);
    let mut odd = stanza(0, false);
    odd.heading = Some("Vehivavy".into());
    let hymns = vec![
        HymnText {
            section: section(Some("Andriamanitra")),
            ..hymn(7, vec![stanza(1, false), stanza(2, false)], None)
        },
        HymnText {
            section: section(Some("Andriamanitra")),
            title: Some("Lohateny".into()),
            refrain_first: true,
            ..hymn(8, vec![stanza(1, true), odd, stanza(5, true)], refrain)
        },
        HymnText {
            section: section(None),
            note: Some("Sal. 23".into()),
            author: Some("J. Andrianaivoravelona".into()),
            first_line: Some("Hafa".into()),
            also: vec!["VH 12".into(), "FD 7".into()],
            ..hymn(10, vec![stanza(1, false)], None)
        },
        HymnText {
            copy_of: Some(("ffpm".into(), 7)),
            words: None,
            ..hymn(11, vec![], None)
        },
        HymnText {
            copy_of: Some(("ffpm".into(), 8)),
            ..hymn(12, vec![stanza(1, false)], None)
        },
    ];
    let written = write(&[("ffpm", &hymns), ("ant", &hymns[..1])]);
    let read = read(&written);
    assert_eq!(read[0], ("ffpm".into(), hymns.clone()));
    assert_eq!(read[1], ("ant".into(), hymns[..1].to_vec()));
}
