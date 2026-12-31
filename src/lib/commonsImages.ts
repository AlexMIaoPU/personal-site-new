/** A picture from Wikimedia Commons that hasn't been credited yet. */
export interface Candidate {
  file: string;
  src: string;
  width: number;
  height: number;
  /** What the picture shows: the title of the article it illustrates. */
  subject: string;
}

export interface Credit {
  /** The picture's page on Commons. */
  page: string;
  creator: string;
  licence: string;
  licenceUrl?: string;
}

export type CreditedImage = Candidate & Credit;

interface CreditResponse {
  query?: {
    pages?: {
      title: string;
      imageinfo?: {
        descriptionurl: string;
        extmetadata?: Partial<Record<'Artist' | 'Attribution' | 'LicenseShortName' | 'LicenseUrl', { value: string }>>;
      }[];
    }[];
  };
}

const API = 'https://commons.wikimedia.org/w/api.php';
const MAX_FILES = 50; // The most the API accepts in one request.

/**
 * The Commons file name in an image address, or undefined if the image isn't on Commons.
 * Images kept on Wikipedia itself are mostly "fair use", which doesn't extend to this site.
 */
export function commonsFile(src: string): string | undefined {
  const [, path] = new URL(src).pathname.split('/wikipedia/commons/');
  if (!path) return undefined;

  // Either a/ab/Name.jpg or thumb/a/ab/Name.jpg/330px-Name.jpg
  const parts = path.split('/');
  const name = parts[0] === 'thumb' ? parts[3] : parts[2];
  return name && decodeURIComponent(name).replaceAll('_', ' ');
}

/** For each list of candidates, the first one with a known creator and licence. */
export async function creditFirst(lists: Candidate[][]): Promise<(CreditedImage | undefined)[]> {
  // Ask about everyone's first choice before anyone's second, in case the limit cuts the list short.
  const depth = Math.max(0, ...lists.map((list) => list.length));
  const files = Array.from({ length: depth }, (_, i) => lists.flatMap((list) => list[i]?.file ?? [])).flat();
  const credits = await fetchCredits([...new Set(files)].slice(0, MAX_FILES));

  return lists.map((list) => {
    for (const candidate of list) {
      const credit = credits.get(candidate.file);
      if (credit) return { ...candidate, ...credit };
    }
    return undefined;
  });
}

async function fetchCredits(files: string[]): Promise<Map<string, Credit>> {
  const credits = new Map<string, Credit>();
  if (files.length === 0) return credits;

  const query = new URLSearchParams({
    origin: '*',
    action: 'query',
    format: 'json',
    formatversion: '2',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiextmetadatalanguage: 'en',
    iiextmetadatafilter: 'Artist|Attribution|LicenseShortName|LicenseUrl',
    titles: files.map((file) => `File:${file}`).join('|'),
  });
  const response = await fetch(`${API}?${query}`, { signal: AbortSignal.timeout(5_000) });
  if (!response.ok) throw new Error(`Wikimedia Commons returned ${response.status}`);

  const { query: result }: CreditResponse = await response.json();
  if (!result?.pages) throw new Error('Wikimedia Commons returned no credits');

  for (const { title, imageinfo } of result.pages) {
    const info = imageinfo?.[0];
    const meta = info?.extmetadata;
    // "Attribution" is the wording the creator asked for, when they gave one.
    const creator = plainText(meta?.Attribution?.value) || plainText(meta?.Artist?.value);
    const licence = plainText(meta?.LicenseShortName?.value);
    if (!info || !creator || !licence) continue;

    credits.set(title.replace(/^File:/, ''), {
      page: info.descriptionurl,
      creator,
      licence,
      licenceUrl: webAddress(meta?.LicenseUrl?.value),
    });
  }
  return credits;
}

// Anyone can edit credits on Commons, so they are only ever used as plain text and http(s) links.
function plainText(html = ''): string {
  const { body } = new DOMParser().parseFromString(html, 'text/html');
  body.querySelectorAll('style, script, [style*="display:none"], [style*="display: none"]').forEach((el) => el.remove());
  return (body.textContent ?? '').replace(/\s+/g, ' ').trim();
}

function webAddress(value?: string): string | undefined {
  if (!value) return undefined;
  try {
    const url = new URL(value, API);
    return ['http:', 'https:'].includes(url.protocol) ? url.href : undefined;
  } catch {
    return undefined;
  }
}
