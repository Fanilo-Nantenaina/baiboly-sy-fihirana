import { planTitle } from "../../application/language/plan";
import { useWords } from "../../application/language/store";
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
  const { plan: words } = useWords();
  const { plan, mark } = usePlan();
  const step = plan && numbered(plan).find((other) => other.query === query);
  if (!step) return null;
  const next = nextUnread(plan, step.index);
  const title = planTitle(plan.title, words);
  return (
    <section className="plan-finish" data-done={step.done}>
      <Button
        variant={step.done ? "ghost" : "primary"}
        aria-pressed={step.done}
        onClick={() => mark(step.index, !step.done)}
      >
        <Icon name="check" />
        {step.done ? words.read : words.markRead}
      </Button>
      {step.done && (
        <div className="plan-finish__after">
          <ProgressBar label={title} value={plan.done} total={plan.steps.length} />
          {next ? (
            <Button variant="chip" onClick={() => onNext(next)}>
              {words.next(next.query)}
            </Button>
          ) : (
            <strong>{words.thanks(title)}</strong>
          )}
        </div>
      )}
    </section>
  );
}
