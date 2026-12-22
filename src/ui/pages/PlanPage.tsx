import { useState } from "react";
import { formatDate } from "../../application/calendar";
import { useNavigation } from "../../application/navigation/store";
import { numbered, readingOf } from "../../application/plan/model";
import { usePlan } from "../../application/plan/store";
import { useToast } from "../../application/toast";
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
  const { go, up } = useNavigation();
  const { plan, start, mark, stop } = usePlan();
  const [choosing, setChoosing] = useState(false);
  const notify = useToast();
  const attempt = (action: Promise<void>, message?: string) =>
    action.then(
      () => message && notify(message),
      () => notify("Tsy nety ilay asa."),
    );
  const begin = (spec: PlanSpec) =>
    attempt(
      start(spec).then(() => setChoosing(false)),
      "Tafatsangana ny drafitra",
    );
  const steps = plan ? numbered(plan) : [];
  const current = plan?.current == null ? undefined : steps[plan.current];
  const listed = {
    onOpen: (step: (typeof steps)[number]) => go(readingOf(step)),
    onMark: (step: (typeof steps)[number], done: boolean) => attempt(mark(step.index, done)),
  };
  return (
    <Screen title="Drafitra famakiana" onBack={up} scrollKey="plan">
      {plan ? (
        <>
          <PlanCard plan={plan} onOpen={() => current && go(readingOf(current))} />
          {plan.finishes && (
            <p className="note">
              Vita amin’ny {formatDate(plan.finishes)} eo ho eo, raha vakina isan’andro. Azonao atao
              ny mijanona dia manohy : tsy misy tara.
            </p>
          )}
          <PlanSteps
            title="Ho vakina"
            steps={steps.filter((step) => !step.done)}
            preview={UPCOMING}
            {...listed}
          />
          <PlanSteps
            title="Voavaky"
            steps={steps.filter((step) => step.done).reverse()}
            preview={READ}
            {...listed}
          />
          <div className="plan-actions">
            <Button variant="chip" aria-expanded={choosing} onClick={() => setChoosing(!choosing)}>
              Hanomboka drafitra hafa
            </Button>
            {choosing && <PlanForm replacing onStart={begin} />}
            <ConfirmButton
              label="Ajanony ity drafitra ity"
              question="Tsindrio indray raha tena hajanona"
              onConfirm={() => attempt(stop())}
            />
          </div>
        </>
      ) : (
        <>
          <Message>
            Vakio tsikelikely ny Baiboly. Isaky ny misokatra ny drafitra dia ny vakiteny manaraka no
            aseho, na firy andro na firy andro no lasa.
          </Message>
          <PlanForm replacing={false} onStart={begin} />
        </>
      )}
    </Screen>
  );
}
