import { useWords } from "../../application/language/store";
import { useState } from "react";
import type { NumberedStep } from "../../application/plan/model";
import { Button } from "../atoms/Button";
import { Heading } from "../atoms/Heading";
import { CheckButton } from "../molecules/CheckButton";
import { ListRow } from "../molecules/ListRow";

interface PlanStepsProps {
  title: string;
  steps: NumberedStep[];
  preview: number;
  onOpen: (step: NumberedStep) => void;
  onMark: (step: NumberedStep, done: boolean) => void;
}

export function PlanSteps({ title, steps, preview, onOpen, onMark }: PlanStepsProps) {
  const { actions, bible, plan } = useWords();
  const [expanded, setExpanded] = useState(false);
  if (steps.length === 0) return null;
  const visible = expanded ? steps : steps.slice(0, preview);
  return (
    <section className="home-section">
      <Heading level={3}>{title}</Heading>
      <ul className="list plan-steps">
        {visible.map((step) => (
          <ListRow
            key={step.index}
            lead={step.index + 1}
            title={step.query}
            detail={bible.verses(step.verses)}
            onSelect={() => onOpen(step)}
            trailing={
              <CheckButton
                label={plan.readStep(step.query)}
                checked={step.done}
                onChange={(done) => onMark(step, done)}
              />
            }
          />
        ))}
      </ul>
      {steps.length > preview && (
        <Button variant="ghost" onClick={() => setExpanded(!expanded)}>
          {expanded ? actions.showLess : actions.showAll(steps.length)}
        </Button>
      )}
    </section>
  );
}
