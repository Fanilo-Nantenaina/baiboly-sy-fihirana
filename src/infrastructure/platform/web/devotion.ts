import { Failure } from "../../../domain/failure";
import { isList, isRecord, isText } from "../../../domain/shape";
import type { CalendarDate, Devotion } from "../../../domain/types";

const SITE = "https://www.fjkm.mg/";

/** Le seul endroit du site qu’un navigateur peut lire d’ici : ni les passages ni les chants n’y sont. */
const LIST = `${SITE}wp-json/wp/v2/mofonaina?per_page=5&_fields=date,title,link`;

const LIMIT_MS = 15_000;

/** « mpianatr&rsquo;i », et l’espace fine que le site oublie devant « ! ». */
const plainText = (html: string) =>
  (new DOMParser().parseFromString(html, "text/html").body.textContent ?? "")
    .trim()
    .replace(/'/g, "’")
    .replace(/\s*([;!?])(?=\s|$)/g, "\u202f$1");

function read(post: unknown): Devotion | null {
  if (!isRecord(post) || !isRecord(post.title)) return null;
  const { date, link, title } = post;
  if (!isText(date) || !isText(link) || !isText(title.rendered) || !link.startsWith(SITE))
    return null;
  const [year, month, day] = date.slice(0, 10).split("-").map(Number);
  return { date: { year, month, day }, title: plainText(title.rendered), page: link, links: [] };
}

const rank = ({ year, month, day }: CalendarDate) => year * 10_000 + month * 100 + day;

/** La plus récente à ce jour. */
export function latestAmong(posts: unknown, today: CalendarDate): Devotion | undefined {
  const known = (isList(posts) ? posts : []).map(read).filter((devotion) => devotion !== null);
  return known
    .filter(({ date }) => rank(date) <= rank(today))
    .sort((a, b) => rank(b.date) - rank(a.date))[0];
}

export async function latestDevotion(today: CalendarDate): Promise<Devotion> {
  const failed = (error: unknown) => Promise.reject(new Failure("network", String(error), error));
  const posts = await fetch(LIST, {
    credentials: "omit",
    referrerPolicy: "no-referrer",
    signal: AbortSignal.timeout?.(LIMIT_MS),
  })
    .then((answer): Promise<unknown> => answer.json())
    .catch(failed);
  return latestAmong(posts, today) ?? failed("aucune méditation reconnue");
}
