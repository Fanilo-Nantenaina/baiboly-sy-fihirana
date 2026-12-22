import { copyText, shareText } from "../infrastructure/device";
import { useToast } from "./toast";

export interface Shareable {
  title: string;
  text: string;
}

export function useSharing() {
  const notify = useToast();
  const attempt = (action: Promise<string | null>) =>
    action.then(
      (message) => message && notify(message),
      () => notify("Tsy nety ilay asa."),
    );
  return {
    copy: (content: Promise<Shareable>) =>
      attempt(content.then(({ text }) => copyText(text)).then(() => "Voadika")),
    share: (content: Promise<Shareable>) =>
      attempt(
        content
          .then(({ text, title }) => shareText(text, title))
          .then((outcome) => (outcome === "copied" ? "Voadika" : null)),
      ),
  };
}
