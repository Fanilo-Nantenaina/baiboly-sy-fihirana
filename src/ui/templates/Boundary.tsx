import { Component, type ErrorInfo, type ReactNode } from "react";
import { enter } from "../../application/appearance/entrance";
import { wordsFor } from "../../application/failures";
import { report } from "../../application/journal";
import { currentWords } from "../../application/language/store";
import { Button } from "../atoms/Button";
import { Message } from "../atoms/Message";

interface BoundaryProps {
  children: ReactNode;
  /** Changer de lieu donne une nouvelle chance à la page. */
  place?: unknown;
  /** Quitte le lieu qui ne s’affiche pas ; à défaut, l’app se rouvre. */
  onLeave?: () => void;
}

interface BoundaryState {
  /** Ce qu’il faut en dire ; rien tant que la page s’affiche. */
  words?: string;
}

/** Une page qui ne peut pas s’afficher le dit, sans emporter les autres. */
export class Boundary extends Component<BoundaryProps, BoundaryState> {
  state: BoundaryState = {};

  static getDerivedStateFromError(error: unknown): BoundaryState {
    return { words: wordsFor(error) };
  }

  componentDidCatch(error: unknown, { componentStack }: ErrorInfo) {
    report(error, componentStack ?? undefined);
    void enter();
  }

  componentDidUpdate({ place }: BoundaryProps) {
    const isElsewhere = place !== this.props.place;
    if (isElsewhere && this.state.words !== undefined) this.setState({ words: undefined });
  }

  render() {
    const { words } = this.state;
    const { children, place, onLeave } = this.props;
    if (words === undefined) return children;
    const { actions } = currentWords();
    return (
      <main className="failure">
        <Message tone="error">{words}</Message>
        <Button onClick={onLeave ?? (() => location.reload())}>
          {place && onLeave ? actions.back : actions.reopenApp}
        </Button>
      </main>
    );
  }
}
