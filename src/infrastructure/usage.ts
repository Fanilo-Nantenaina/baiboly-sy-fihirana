import { Failure } from "../domain/failure";
import { REPOSITORY, usageOf, type PublishedRelease, type Usage } from "../domain/usage";

const RELEASES = `https://api.github.com/repos/${REPOSITORY}/releases?per_page=100`;

export async function readUsage(): Promise<Usage> {
  try {
    const response = await fetch(RELEASES, { credentials: "omit", referrerPolicy: "no-referrer" });
    if (!response.ok) throw new Error(`${RELEASES} : ${response.status}`);
    return usageOf((await response.json()) as PublishedRelease[]);
  } catch (error) {
    throw new Failure("network", String(error));
  }
}
