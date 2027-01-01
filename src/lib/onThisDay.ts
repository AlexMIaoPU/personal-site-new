import { commonsFile, creditFirst, type Candidate, type CreditedImage } from './commonsImages';

export interface Article {
  title: string;
  url: string;
  summary: string;
}

export interface HistoryEvent {
  /** Years BC are negative: -43 is 43 BC. There is no year 0. */
  year: number;
  text: string;
  article: Article;
  image?: CreditedImage;
}

interface FeedPage {
  titles?: { normalized?: string };
  description?: string;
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
const CACHE_KEY = 'guess-the-year';
/** Raise this when events are put together differently, so copies saved earlier that day aren't used. */
const CACHE_VERSION = 2;

/**
 * Wikipedia's hand-picked events for the day, from this browser's saved copy if it has one.
 * Only one day is kept: a new day overwrites the last.
 */
export async function getEvents(date: Date): Promise<HistoryEvent[]> {
  const day = `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;

  const saved = readCache(day);
  if (saved) return saved;

  const feed = (await fetchFeed(date)).map((event) => ({ ...event, pages: bestFirst(event) }));
  const events: HistoryEvent[] = [];
  const pictures: Candidate[][] = [];
  for (const { year, text, pages } of feed) {
    const url = pages[0]?.content_urls?.desktop?.page;
    if (!url) continue;
    events.push({
      year,
      // Drop notes such as "(pictured)", which refer to an image on Wikipedia's own page.
      text: text
        .replace(/\s*\([^()]*\b(?:pictured|depicted|shown)\b[^()]*\)/gi, '')
        .replace(/\s+(?=[,.;])/g, ''),
      article: { title: pages[0].titles?.normalized ?? 'Wikipedia article', url, summary: pages[0].extract ?? '' },
    });
    pictures.push(pages.flatMap(toCandidate));
  }

  try {
    const images = await creditFirst(pictures);
    images.forEach((image, i) => (events[i].image = image));
  } catch (error) {
    // Pictures can't be shown without credits. This isn't saved, so the next visit tries again.
    console.error('Guess the year pictures:', error);
    return events;
  }

  if (events.length > 0) writeCache(day, events);
  return events;
}

/** The event's linked articles, with the most specific to the event first. */
function bestFirst({ year, text, pages = [] }: FeedEvent): FeedPage[] {
  // The feed uses non-breaking spaces in names, but not in article titles.
  const plain = text.replace(/\s+/g, ' ');
  // "... the town of Ortona (pictured)" says which subject Wikipedia chose to show.
  const pictured = plain.match(/(\S+) \([^()]*\b(?:pictured|depicted|shown)\b/)?.[1];
  // "World War II: ..." names the backdrop, not the event, so its article is the last resort.
  const backdrop = plain.match(/^([^:]+):/)?.[1];

  // An article about the event itself tends to have the year in its title, or to be described as
  // "1776 American Revolutionary War incident" or "January 1945 Nazi air force offensive".
  const inTitle = new RegExp(`\\b${Math.abs(year)}\\b`);
  const inDescription = new RegExp(`^(?:\\w+ )?${Math.abs(year)}\\b`);

  const rank = ({ titles, description = '' }: FeedPage) => {
    const title = titles?.normalized ?? '';
    // Titles can end with a note, as in "War in Somalia (2006–2009)".
    if (title.replace(/ \([^()]*\)$/, '') === backdrop) return 3;
    if (pictured && title.includes(pictured)) return 0;
    return inTitle.test(title) || inDescription.test(description) ? 1 : 2;
  };
  return pages.toSorted((a, b) => rank(a) - rank(b));
}

function toCandidate({ thumbnail, titles }: FeedPage): Candidate[] {
  const file = thumbnail && commonsFile(thumbnail.source);
  if (!file) return [];
  const { source: src, width, height } = thumbnail;
  return [{ file, src, width, height, subject: titles?.normalized ?? '' }];
}

// Storage can be blocked, full or hold bad data. In each case, carry on without it.
function readCache(day: string): HistoryEvent[] | undefined {
  try {
    const saved = JSON.parse(localStorage.getItem(CACHE_KEY) ?? 'null');
    if (saved?.version === CACHE_VERSION && saved.day === day && Array.isArray(saved.events)) return saved.events;
  } catch {}
  return undefined;
}

function writeCache(day: string, events: HistoryEvent[]): void {
  try {
    localStorage.setItem(CACHE_KEY, JSON.stringify({ version: CACHE_VERSION, day, events }));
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

/** How many years lie between two years, either of which can be BC. */
export function yearsApart(a: number, b: number): number {
  // 1 BC was followed directly by AD 1.
  return Math.abs(a - b) - (a < 0 !== b < 0 ? 1 : 0);
}

/** Blanks out anything in `text` that looks like a year, along with the `answer` itself. */
export function hideYears(text: string, answer: number): string {
  return text
    // "43 BC", "49–45 BC" and "AD 79", including the letters, which would give away the era.
    .replace(/(?<![\d,.])(?:\bAD\s\d{1,4}|\d{1,4}(?:[–-]\d{1,4})?\s(?:BCE?|AD|CE))\b/g, '____')
    .replace(/\b(?:1\d{3}|20\d{2})(?:[–-]\d{2,4})?(?=s?\b)/g, '____')
    .replace(new RegExp(`(?<![\\d,.])${Math.abs(answer)}(?![\\d,.]\\d|\\d)`, 'g'), '____');
}
