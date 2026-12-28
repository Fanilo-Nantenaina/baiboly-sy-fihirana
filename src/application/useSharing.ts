import { copyText, HAS_SHARE_SHEET, shareImage, shareText } from "../infrastructure/device";
import { useWords } from "./language/store";
import { useAttempt } from "./useAttempt";

export interface Shareable {
  title: string;
  text: string;
}

export function useSharing() {
  const { done: said } = useWords();
  const attempt = useAttempt();
  return {
    shareImage: (canvas: HTMLCanvasElement, name: string) =>
      attempt(
        shareImage(canvas.toDataURL("image/png").split(",")[1], name).then((done) =>
          done && !HAS_SHARE_SHEET ? said.imageSaved : null,
        ),
      ),
    copy: (content: Promise<Shareable>) =>
      attempt(content.then(({ text }) => copyText(text)).then(() => said.copied)),
    share: (content: Promise<Shareable>) =>
      attempt(
        content
          .then(({ text, title }) => shareText(text, title))
          .then((outcome) => (outcome === "copied" ? said.copied : null)),
      ),
  };
}
