use fihirana_core::calendar::Date;
use fihirana_core::plan::{Plan, PlanDraft, PlanRepository, PlanStep};

fn draft(title: &str, queries: &[&str]) -> PlanDraft {
    let step = |query: &&str| PlanStep {
        query: (*query).into(),
        verses: 10,
    };
    PlanDraft {
        title: title.into(),
        steps: queries.iter().map(step).collect(),
    }
}

fn day() -> Date {
    Date::new(2026, 12, 22)
}

fn read(plans: &impl PlanRepository) -> Plan {
    plans.plan().unwrap().unwrap()
}

pub fn plan<P: PlanRepository>(open: impl Fn() -> P) {
    marks_need_a_plan(&open());
    a_step_keeps_its_first_day(&open());
    a_new_plan_replaces_the_other(&open());
}

fn marks_need_a_plan(plans: &impl PlanRepository) {
    plans.mark(0, Some(day())).unwrap();
    plans.stop().unwrap();
    assert_eq!(plans.plan().unwrap(), None);
}

fn a_step_keeps_its_first_day(plans: &impl PlanRepository) {
    let marka = draft("Marka", &["Marka 1", "Marka 2"]);
    plans.start(&marka, day()).unwrap();
    assert_eq!(read(plans).steps, marka.steps);
    plans.mark(1, Some(day())).unwrap();
    plans.mark(1, Some(day().plus(1))).unwrap();
    plans.mark(9, Some(day())).unwrap();
    assert_eq!(read(plans).done, [None, Some(day())]);
    plans.mark(1, None).unwrap();
    plans.mark(1, None).unwrap();
    assert_eq!(read(plans).done, [None, None]);
    plans.mark(1, Some(day().plus(2))).unwrap();
    assert_eq!(read(plans).done, [None, Some(day().plus(2))]);
}

fn a_new_plan_replaces_the_other(plans: &impl PlanRepository) {
    plans.start(&draft("Marka", &["Marka 1"]), day()).unwrap();
    plans.mark(0, Some(day())).unwrap();
    plans
        .start(&draft("Jaona", &["Jaona 1"]), day().plus(1))
        .unwrap();
    let next = read(plans);
    assert_eq!((next.title.as_str(), next.done), ("Jaona", vec![None]));
    plans.stop().unwrap();
    assert_eq!(plans.plan().unwrap(), None);
}
