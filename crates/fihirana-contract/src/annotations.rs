use fihirana_core::annotations::{Annotation, AnnotationRepository, MarkColor};
use fihirana_core::quote::VerseId;

fn verse(chapter: u32, n: u32) -> VerseId {
    VerseId {
        book: "JHN".into(),
        chapter,
        n,
    }
}

/// L’ordre n’est pas promis : `in_book_order` range les annotations.
fn read(annotations: &impl AnnotationRepository) -> Vec<Annotation> {
    let mut all = annotations.annotations().unwrap();
    all.sort_by_key(|a| (a.chapter, a.n));
    all
}

pub fn annotations<A: AnnotationRepository>(open: impl Fn() -> A) {
    color_and_note_live_side_by_side(&open());
    an_empty_annotation_is_removed(&open());
}

fn color_and_note_live_side_by_side(annotations: &impl AnnotationRepository) {
    let both = [verse(3, 16), verse(3, 17)];
    annotations
        .set_color(&both, Some(MarkColor::Green))
        .unwrap();
    annotations.set_note(&both[0], "  Fitiavana \n").unwrap();
    annotations
        .set_color(&both[..1], Some(MarkColor::Blue))
        .unwrap();
    annotations.set_note(&verse(4, 1), "Loharano").unwrap();
    let kept: Vec<_> = read(annotations)
        .into_iter()
        .map(|a| ((a.chapter, a.n), a.color, a.note))
        .collect();
    let expected = [
        ((3, 16), Some(MarkColor::Blue), Some("Fitiavana".to_owned())),
        ((3, 17), Some(MarkColor::Green), None),
        ((4, 1), None, Some("Loharano".to_owned())),
    ];
    assert_eq!(kept, expected);
}

fn an_empty_annotation_is_removed(annotations: &impl AnnotationRepository) {
    let here = [verse(3, 16)];
    annotations.set_color(&here, Some(MarkColor::Pink)).unwrap();
    annotations.set_note(&here[0], "naoty").unwrap();
    annotations.set_color(&here, None).unwrap();
    assert_eq!(read(annotations)[0].color, None);
    annotations.set_note(&here[0], " ").unwrap();
    annotations.set_color(&here, None).unwrap();
    assert!(read(annotations).is_empty());
}
