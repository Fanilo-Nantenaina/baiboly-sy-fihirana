import type { TextareaHTMLAttributes } from "react";

export function TextArea({ className = "", ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement>) {
  return <textarea className={`text-input text-area ${className}`.trim()} {...rest} />;
}
