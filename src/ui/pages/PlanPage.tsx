import { useWords } from "../../application/language/store";
import { useState } from "react";
import { useNavigation } from "../../application/navigation/store";
import { numbered, readingOf } from "../../application/plan/model";
import { usePlan } from "../../application/plan/store";
import { useAttempt } from "../../application/useAttempt";
import type { PlanSpec } from "../../domain/types";
import { Button } from "../atoms/Button";
import { Message } from "../atoms/Message";
import { ConfirmButton } from "../molecules/ConfirmButton";
import { PlanCard } from "../molecules/PlanCard";
import { PlanForm } from "../organisms/PlanForm";
import { PlanSteps } from "../organisms/PlanSteps";
import { Screen } from "../templates/Screen";

const UPCOMING = 7;
const READ = 3;

export function PlanPage() {
  const { plan: words, pages, dates } = useWords();
  const { go, up } = useNavigation();
  const { plan, start, mark, stop } = usePlan();
  const [choosing, setChoosing] = useState(false);
  const attempt = useAttempt();
  const begin = (spec: PlanSpec) =>
    attempt(
      start(spec).then(() => {
        setChoosing(false);
        return words.started;
      }),
    );
  const steps = plan ? numbered(plan) : [];
  const current = plan?.current == null ? undefined : steps[plan.current];
  const listed = {
    onOpen: (step: (typeof steps)[number]) => go(readingOf(step)),
    onMark: (step: (typeof steps)[number], done: boolean) => attempt(mark(step.index, done)),
  };
  return (
    <Screen title={pages.plan} onBack={up} scrollKey="plan">
      {plan ? (
        <>
          <PlanCard plan={plan} onOpen={() => current && go(readingOf(current))} />
          {plan.finishes && (
            <p className="note">{words.finishesAbout(dates.date(plan.finishes))}</p>
          )}
          <PlanSteps
            title={words.unread}
            steps={steps.filter((step) => !step.done)}
            preview={UPCOMING}
            {...listed}
          />
          <PlanSteps
            title={words.read}
            steps={steps.filter((step) => step.done).reverse()}
            preview={READ}
            {...listed}
          />
          <div className="plan-actions">
            <Button variant="chip" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
              {words.startAnother}
            </Button>
            {choosing && <PlanForm replacing onStart={begin} />}
            <ConfirmButton
              label={words.stop}
              question={words.stopSure}
              onConfirm={() => attempt(stop())}
            />
          </div>
        </>
      ) : (
        <>
          <Message>{words.intro}</Message>
          <PlanForm replacing={false} onStart={begin} />
        </>
      )}
    </Screen>
  );
}
