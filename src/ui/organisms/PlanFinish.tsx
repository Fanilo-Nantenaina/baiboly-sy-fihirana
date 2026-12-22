import { nextUnread, numbered, type NumberedStep } from "../../application/plan/model";
import { usePlan } from "../../application/plan/store";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { ProgressBar } from "../atoms/ProgressBar";

interface PlanFinishProps {
  query: string;
  onNext: (step: NumberedStep) => void;
}

export function PlanFinish({ query, onNext }: PlanFinishProps) {
  const { plan, mark } = usePlan();
  const step = plan && numbered(plan).find((other) => other.query === query);
  if (!step) return null;
  const next = nextUnread(plan, step.index);
  return (
    <section className="plan-finish" data-done={step.done}>
      <Button
        variant={step.done ? "ghost" : "primary"}
        aria-pressed={step.done}
        onClick={() => mark(step.index, !step.done)}
      >
        <Icon name="check" />
        {step.done ? "Voavaky" : "Vita"}
      </Button>
      {step.done && (
        <div className="plan-finish__after">
          <ProgressBar label={plan.title} value={plan.done} total={plan.steps.length} />
          {next ? (
            <Button variant="chip" onClick={() => onNext(next)}>
              Manaraka : {next.query}
            </Button>
          ) : (
            <strong>Vita ny drafitra : {plan.title}. Misaotra an’Andriamanitra !</strong>
          )}
        </div>
      )}
    </section>
  );
}
