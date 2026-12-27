use super::{CommandResult, with};
use fihirana_core::calendar::Date;
use fihirana_core::plan::{PlanPreview, PlanProgress, PlanRepository, PlanSpec};
use fihirana_library::Library;
use fihirana_store::SqlitePlans;
use std::sync::Mutex;
use tauri::State;

type Plans<'a> = State<'a, Mutex<SqlitePlans>>;
type Content<'a> = State<'a, Mutex<Library>>;

#[tauri::command]
pub fn plan(plans: Plans<'_>, today: Date) -> CommandResult<Option<PlanProgress>> {
    with(&plans, |p| Ok(p.plan()?.map(|plan| plan.progress(today))))
}

#[tauri::command]
pub fn preview_plan(
    content: Content<'_>,
    spec: PlanSpec,
    today: Date,
) -> CommandResult<PlanPreview> {
    with(&content, |l| Ok(l.draft_plan(&spec)?.preview(today)))
}

#[tauri::command]
pub fn start_plan(
    content: Content<'_>,
    plans: Plans<'_>,
    spec: PlanSpec,
    today: Date,
) -> CommandResult<()> {
    let draft = with(&content, |l| l.draft_plan(&spec))?;
    with(&plans, |p| p.start(&draft, today))
}

#[tauri::command]
pub fn mark_plan_step(plans: Plans<'_>, step: usize, done: Option<Date>) -> CommandResult<()> {
    with(&plans, |p| p.mark(step, done))
}

#[tauri::command]
pub fn stop_plan(plans: Plans<'_>) -> CommandResult<()> {
    with(&plans, |p| p.stop())
}
