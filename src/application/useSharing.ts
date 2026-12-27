import { copyText, HAS_SHARE_SHEET, shareImage, shareText } from "../infrastructure/device";
import { useAttempt } from "./useAttempt";

export interface Shareable {
  title: string;
  text: string;
}

export function useSharing() {
  const attempt = useAttempt();
  return {
    shareImage: (canvas: HTMLCanvasElement, name: string) =>
      attempt(
        shareImage(canvas.toDataURL("image/png").split(",")[1], name).then((done) =>
          done && !HAS_SHARE_SHEET ? "Voatahiry ny sary" : null,
        ),
      ),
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
