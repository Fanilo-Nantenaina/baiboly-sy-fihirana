import { useEffect, useRef, useState, type FormEvent } from "react";
import { Button } from "../atoms/Button";
import { Icon } from "../atoms/Icon";
import { TextInput } from "../atoms/TextInput";

interface SearchBarProps {
  value: string;
  onSubmit: (value: string) => void;
  onChange?: (value: string) => void;
  placeholder?: string;
  compact?: boolean;
}

export function SearchBar({
  value,
  onSubmit,
  onChange,
  placeholder = "452 37 210 · Jao 3:16 · teny",
  compact = false,
}: SearchBarProps) {
  const [draft, setDraft] = useState(value);
  const input = useRef<HTMLInputElement>(null);
  useEffect(() => setDraft(value), [value]);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    input.current?.blur();
    const query = draft.trim();
    if (query) onSubmit(query);
  };
  return (
    <form className="search-bar" role="search" onSubmit={submit}>
      <TextInput
        ref={input}
        type="search"
        inputMode="search"
        enterKeyHint="search"
        value={draft}
        onChange={(event) => {
          setDraft(event.target.value);
          onChange?.(event.target.value);
        }}
        placeholder={placeholder}
        aria-label="Hira, andinin-teny na teny hotadiavina"
      />
      {!compact && (
        <Button type="submit" aria-label="Tadiavina">
          <Icon name="search" />
        </Button>
      )}
    </form>
  );
}
