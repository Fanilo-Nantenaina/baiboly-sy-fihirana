import { useWords } from "../../application/language/store";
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
  placeholder,
  compact = false,
}: SearchBarProps) {
  const { search } = useWords();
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
        placeholder={placeholder ?? search.placeholder}
        aria-label={search.label}
      />
      {!compact && (
        <Button type="submit" aria-label={search.submit}>
          <Icon name="search" />
        </Button>
      )}
    </form>
  );
}
