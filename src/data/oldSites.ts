export interface OldSite {
  address: string;
  /** The saved copy's date and time, as it appears in its web.archive.org address. */
  saved: string;
}

// Each copy was opened and checked, because many saved copies are broken or are just error pages.
export const oldSites: OldSite[] = [
  { address: 'www.altavista.com', saved: '19991115154320' },
  { address: 'www.apple.com', saved: '20011101023644' },
  { address: 'news.bbc.co.uk', saved: '20001206020700' },
  { address: 'www.ebay.com', saved: '19991103051532' },
  { address: 'www.flickr.com', saved: '20051201085439' },
  { address: 'www.geocities.com', saved: '19990125095557' },
  { address: 'www.google.com', saved: '19991129021746' },
  { address: 'www.microsoft.com', saved: '19991110074017' },
  { address: 'www.nasa.gov', saved: '19991109105105' },
  { address: 'www.netscape.com', saved: '19981111184159' },
  { address: 'slashdot.org', saved: '20001203170000' },
  { address: 'www.wikipedia.org', saved: '20021113090657' },
  { address: 'www.winamp.com', saved: '20001202181200' },
  { address: 'www.yahoo.com', saved: '19981212034238' },
  { address: 'www.youtube.com', saved: '20060101075658' },
];
