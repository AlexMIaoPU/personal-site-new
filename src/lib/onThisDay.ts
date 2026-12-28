import { commonsFile, type CommonsImage } from './commonsImages';

export interface Article {
  title: string;
  url: string;
  summary: string;
  /** Only set for pictures on Wikimedia Commons. */
  image?: CommonsImage;
}

export interface HistoryEvent {
  year: number;
  text: string;
  article: Article;
}

interface FeedPage {
  titles?: { normalized?: string };
  extract?: string;
  content_urls?: { desktop?: { page?: string } };
  thumbnail?: { source: string; width: number; height: number };
}

interface FeedEvent {
  year: number;
  text: string;
  pages?: FeedPage[];
}

const FEED = 'https://en.wikipedia.org/api/rest_v1/feed/onthisday/selected';
const CACHE_KEY = 'history-events';

/**
 * Wikipedia's hand-picked events for the day, from this browser's saved copy if it has one.
 * Only one day is kept: a new day overwrites the last.
 */
export async function getEvents(date: Date): Promise<HistoryEvent[]> {
  const day = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

  const saved = readCache(day);
  if (saved) return saved;

  const events = (await fetchFeed(date)).flatMap((event) => {
    const article = bestArticle(event);
    // Drop notes such as "(pictured)", which refer to an image on Wikipedia's own page.
    const text = event.text.replace(/\s*\([^()]*\b(?:pictured|depicted|shown)\b[^()]*\)/gi, '');
    return article ? { year: event.year, text, article } : [];
  });

  if (events.length > 0) writeCache(day, events);
  return events;
}

/** The linked article that is most specific to the event. */
function bestArticle({ text, pages = [] }: FeedEvent): Article | undefined {
  // The feed uses non-breaking spaces in names, but not in article titles.
  const plain = text.replace(/\s+/g, ' ');
  // "... the town of Ortona (pictured)" says which subject Wikipedia chose to show.
  const pictured = plain.match(/(\S+) \([^()]*\b(?:pictured|depicted|shown)\b/)?.[1];
  // "World War II: ..." names the backdrop, not the event, so its article is the last resort.
  const backdrop = plain.match(/^([^:]+):/)?.[1];

  const rank = ({ titles }: FeedPage) => {
    const title = titles?.normalized ?? '';
    if (title === backdrop) return 2;
    return pictured && title.includes(pictured) ? 0 : 1;
  };

  const [best] = pages.toSorted((a, b) => rank(a) - rank(b));
  const url = best?.content_urls?.desktop?.page;
  if (!url) return undefined;

  const file = best.thumbnail && commonsFile(best.thumbnail.source);
  return {
    title: best.titles?.normalized ?? 'Wikipedia article',
    url,
    summary: best.extract ?? '',
    image: file
      ? { file, src: best.thumbnail!.source, width: best.thumbnail!.width, height: best.thumbnail!.height }
      : undefined,
  };
}

// Storage can be blocked, full or hold bad data. In each case, carry on without it.
function readCache(day: string): HistoryEvent[] | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
    if (saved?.day === day && Array.isArray(saved.events)) return saved.events;
  } catch {}
  return undefined;
}

function writeCache(day: string, events: HistoryEvent[]): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ day, events }));
  } catch {}
}

async function fetchFeed(date: Date): Promise<FeedEvent[]> {
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');

  const response = await fetch(`${FEED}/${month}/${day}`, { signal: AbortSignal.timeout(10_000) });
  if (!response.ok) throw new Error(`Wikipedia returned ${response.status}`);

  const { selected = [] }: { selected?: FeedEvent[] } = await response.json();
  return selected;
}

export function formatYear(year: number): string {
  return year < 0 ? `${-year} BC` : String(year);
}
