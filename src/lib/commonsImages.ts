export interface CommonsImage {
  file: string;
  src: string;
  width: number;
  height: number;
}

export interface Credit {
  /** The picture's page on Commons. */
  page: string;
  creator: string;
  licence: string;
  licenceUrl?: string;
}

interface CreditResponse {
  query?: {
    pages?: {
      imageinfo?: {
        descriptionurl: string;
        extmetadata?: Partial<Record<'Artist' | 'Attribution' | 'LicenseShortName' | 'LicenseUrl', { value: string }>>;
      }[];
    }[];
  };
}

const API = 'https://commons.wikimedia.org/w/api.php';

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
  return name && decodeURIComponent(name);
}

/** Who made a Commons picture and its licence, or undefined if either is unknown. */
export async function fetchCredit(file: string): Promise<Credit | undefined> {
  const query = new URLSearchParams({
    origin: '*',
    action: 'query',
    format: 'json',
    formatversion: '2',
    prop: 'imageinfo',
    iiprop: 'url|extmetadata',
    iiextmetadatalanguage: 'en',
    iiextmetadatafilter: 'Artist|Attribution|LicenseShortName|LicenseUrl',
    titles: `File:${file}`,
  });
  const response = await fetch(`${API}?${query}`, { signal: AbortSignal.timeout(5_000) });
  if (!response.ok) throw new Error(`Wikimedia Commons returned ${response.status}`);

  const { query: result }: CreditResponse = await response.json();
  const info = result?.pages?.[0]?.imageinfo?.[0];
  const meta = info?.extmetadata;
  // "Attribution" is the wording the creator asked for, when they gave one.
  const creator = plainText(meta?.Attribution?.value) || plainText(meta?.Artist?.value);
  const licence = plainText(meta?.LicenseShortName?.value);
  if (!info || !creator || !licence) return undefined;

  return { page: info.descriptionurl, creator, licence, licenceUrl: webAddress(meta?.LicenseUrl?.value) };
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
