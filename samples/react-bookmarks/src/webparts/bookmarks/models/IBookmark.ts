export interface IBookmark {
  id: number;
  label: string;   // list Title
  url: string;     // from the LinkUrl hyperlink field
  order: number;   // SortOrder; smaller shows first
}

/**
 * A SharePoint hyperlink field comes back as { Url, Description } (or a "url, desc"
 * string). Take the url, and only allow safe schemes (drop javascript:/data:/vbscript:).
 */
export function parseUrlField(raw: unknown): string {
  if (!raw) { return ''; }
  let url: string;
  if (typeof raw === 'object' && 'Url' in (raw as object)) {
    url = ((raw as { Url?: string }).Url || '').trim();
  } else {
    const s = raw.toString();
    const comma = s.indexOf(',');
    url = (comma >= 0 ? s.substring(0, comma) : s).trim();
  }
  return /^(https?:|mailto:|#|\/)/i.test(url) ? url : '';
}

/**
 * Normalise a URL typed by an end user before it is saved. Allows http(s), mailto,
 * site-relative and anchor links; bare domains (contoso.com/page) get https:// added.
 * Anything with an unsafe or unrecognised scheme returns '' so the caller can reject it.
 */
export function sanitizeUrl(raw: string): string {
  let url = (raw || '').trim();
  if (!url) { return ''; }
  if (!/^(https?:|mailto:|#|\/)/i.test(url)) {
    // looks like a bare domain? assume https.
    if (/^[\w-]+(\.[\w-]+)+(\/.*)?$/i.test(url)) {
      url = 'https://' + url;
    } else {
      return '';
    }
  }
  return /^(https?:|mailto:|#|\/)/i.test(url) ? url : '';
}
