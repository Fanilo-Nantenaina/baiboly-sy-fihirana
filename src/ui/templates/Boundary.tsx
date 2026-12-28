import { Component, type ReactNode } from "react";
import { enter } from "../../application/appearance/entrance";
import { wordsFor } from "../../application/failures";
import { report } from "../../application/journal";
import { currentWords } from "../../application/language/store";
import { Button } from "../atoms/Button";
import { Message } from "../atoms/Message";

interface BoundaryState {
  /** Ce qu’il faut en dire ; rien tant que la page s’affiche. */
  words?: string;
}

/** Une page qui ne peut pas s’afficher le dit, sans emporter les autres. */
export class Boundary extends Component<{ children: ReactNode }, BoundaryState> {
  state: BoundaryState = {};

  static getDerivedStateFromError(error: unknown): BoundaryState {
    return { words: wordsFor(error) };
  }

  componentDidCatch(error: unknown) {
    report(error);
    void enter();
  }

  render() {
    const { words } = this.state;
    if (words === undefined) return this.props.children;
    return (
      <main className="failure">
        <Message tone="error">{words}</Message>
        <Button onClick={() => location.reload()}>{currentWords().actions.reopenApp}</Button>
      </main>
    );
  }
}
