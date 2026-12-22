import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { TextInput } from "../atoms/TextInput";

interface SearchBarProps {
  value: string;
  onSubmit: (value: string) => void;
  compact?: boolean;
}

export function SearchBar({ value, onSubmit, compact = false }: SearchBarProps) {
  const [draft, setDraft] = useState(value);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setDraft(value), [value]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    input.current?.blur();
    onSubmit(draft.trim());
  };
  return (
    <form className="search-bar" role="search" onSubmit={submit}>
      <TextInput
        ref={input}
        type="search"
        inputMode="search"
        enterKeyHint="search"
        value={draft}
        onChange={(event) => setDraft(event.target.value)}
        placeholder="452 · Jao 3:16 ; Sal 23 · teny"
        aria-label="Hira, andinin-teny na teny hotadiavina"
      />
      {!compact && (
        <Button type="submit" aria-label="Tadiavo">
          <Icon name="search" />
        </Button>
      )}
    </form>
  );
}
