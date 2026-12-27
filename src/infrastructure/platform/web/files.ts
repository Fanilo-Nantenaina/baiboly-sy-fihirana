const LINK_LIFE_MS = 60_000;

function download(file: File) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), LINK_LIFE_MS);
}

export const abandoned = (error: unknown) =>
  error instanceof DOMException && error.name === "AbortError";

/** Partage le fichier, ou l’enregistre là où rien ne partage ; `false` si l’on renonce. */
export async function deliver(file: File): Promise<boolean> {
  const content = { files: [file] };
  if (!matchMedia("(pointer: coarse)").matches || !navigator.canShare?.(content)) {
    download(file);
    return true;
  }
  try {
    await navigator.share(content);
    return true;
  } catch (error) {
    if (abandoned(error)) return false;
    download(file);
    return true;
  }
}
