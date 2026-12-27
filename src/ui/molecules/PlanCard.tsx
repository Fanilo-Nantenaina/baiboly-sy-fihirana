import type { PlanProgress } from "../../domain/types";
import { Icon } from "../atoms/Icon";
import { ProgressBar } from "../atoms/ProgressBar";

interface PlanCardProps {
  plan: PlanProgress;
  onOpen: () => void;
}

function caption({ current, read_today }: PlanProgress): string {
  if (current === null) return "Vita ny drafitra";
  return read_today ? "Vita ny anio · Manaraka" : "Vakiteny anio";
}

export function PlanCard({ plan, onOpen }: PlanCardProps) {
  const { title, steps, done, current } = plan;
  return (
    <button type="button" className="plan-card" onClick={onOpen}>
      <Icon name={current === null ? "check" : "plan"} inked />
      <span className="plan-card__body">
        <span className="plan-card__caption">{caption(plan)}</span>
        <strong>{current === null ? title : steps[current].query}</strong>
        <ProgressBar label={title} value={done} total={steps.length} />
        <span className="plan-card__caption">
          {title} · {done} / {steps.length}
        </span>
      </span>
    </button>
  );
}
