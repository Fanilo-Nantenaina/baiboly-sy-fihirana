import type { Words } from "../../application/language/catalogs";
import { planTitle } from "../../application/language/plan";
import { useWords } from "../../application/language/store";
import type { PlanProgress } from "../../domain/types";
import { Icon } from "../atoms/Icon";
import { ProgressBar } from "../atoms/ProgressBar";

interface PlanCardProps {
  plan: PlanProgress;
  onOpen: () => void;
}

function caption({ current, read_today }: PlanProgress, words: Words["plan"]): string {
  if (current === null) return words.finished;
  return read_today ? words.todayDone : words.today;
}

export function PlanCard({ plan, onOpen }: PlanCardProps) {
  const { plan: words } = useWords();
  const { steps, done, current } = plan;
  const title = planTitle(plan.title, words);
  return (
    <button type="button" className="plan-card" onClick={onOpen}>
      <Icon name={current === null ? "check" : "plan"} inked />
      <span className="plan-card__body">
        <span className="plan-card__caption">{caption(plan, words)}</span>
        <strong>{current === null ? title : steps[current].query}</strong>
        <ProgressBar label={title} value={done} total={steps.length} />
        <span className="plan-card__caption">
          {title} · {done} / {steps.length}
        </span>
      </span>
    </button>
  );
}
