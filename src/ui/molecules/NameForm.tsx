import { useState, type FormEvent } from "react";
import { Button } from "../atoms/Button";
import { TextInput } from "../atoms/TextInput";

interface NameFormProps {
  label: string;
  initial?: string;
  action: string;
  onSubmit: (name: string) => void;
}

export function NameForm({ label, initial = "", action, onSubmit }: NameFormProps) {
  const [name, setName] = useState(initial);
  const submit = (event: FormEvent) => {
    event.preventDefault();
    const trimmed = name.trim();
    if (trimmed) onSubmit(trimmed);
  };
  return (
    <form className="name-form" onSubmit={submit}>
      <TextInput
        value={name}
        onChange={(event) => setName(event.target.value)}
        aria-label={label}
        placeholder={label}
        enterKeyHint="done"
      />
      <Button type="submit" disabled={!name.trim()}>
        {action}
      </Button>
    </form>
  );
}
