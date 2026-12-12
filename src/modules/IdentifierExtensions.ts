import { extractUrlsFromSchema } from './SchemaExtensions';
import { extractUrlsFromSelection } from './SelectionExtensions';
import { equiv, is } from './WindowExtensions';

/**
 * Collects URLs from the current document based on various identifiers and patterns.
 * @returns {string[]}
 */
export function collect(): string[] {
  return Array.from(
    new Set([
      ...extractUrlsFromSelection(document),
      ...extractUrlsFromSchema(document),
      ...ifAmazon(),
      ...ifDLsite(),
      ...ifPixiv(),
      ...ifRakuten(),
      ...ifSteam(),
      ...ifYouTube(),
    ]),
  )
    .filter(Boolean)
    .filter(href => {
      try {
        return /^https?:$/.test(new URL(href).protocol);
      } catch {
        return false;
      }
    })
    .map(href => {
      const url = new URL(href);
      if (
        url.hostname === location.hostname &&
        url.protocol !== location.protocol
      )
        url.protocol = location.protocol;
      return url.href;
    })
    .filter(href => !equiv(location, href))
    .sort(new Intl.Collator(undefined, { numeric: true }).compare);

  function ifAmazon(): string[] {
    if (!is('amazon.co.jp')) return [];
    const asin = extractAmazonAsin(document);
    if (!asin) return [];
    const url = toCalil(asin) ?? toKeepa(asin);
    return url ? [url] : [];
  }
  function ifDLsite(): string[] {
    if (!is('dlsite.com')) return [];
    const origin = 'https://dlwatcher.com';
    const product_id = document.querySelector(
      '#work_buy_box_wrapper > [data-product_id]',
    );
    if (product_id instanceof HTMLElement)
      return [`${origin}/product/${product_id.dataset.product_id}`];
    const maker_id = document.querySelector('#main_inner [data-follow-key]');
    if (maker_id instanceof HTMLElement)
      return [`${origin}/maker/${maker_id.dataset.followKey}`];
    return [];
  }
  function ifPixiv(): string[] {
    if (!is('pixiv.net')) return [];
    if (location.pathname === '/history.php') {
      const ids = performance
        .getEntriesByType('resource')
        .filter(e => e instanceof PerformanceResourceTiming)
        .filter(e => e.initiatorType === 'fetch')
        .sort((a, b) => b.responseEnd - a.responseEnd)
        .map(e => new URL(e.name))
        .filter(
          u =>
            u.origin === location.origin &&
            u.pathname === '/ajax/illust/detail',
        )
        .map(u => u.searchParams.get('illust_ids'))
        .find(Boolean);
      if (!ids) return [];
      return ids
        .split(',')
        .filter(Boolean)
        .map(id => `https://www.pixiv.net/artworks/${id}`);
    }
    const following = new URLPattern({ pathname: '/users/:user_id/following' });
    if (following.test(location.href)) {
      const match = following.exec(location.href);
      return Array.from(
        document.querySelectorAll('a[data-gtm-value][href^="/users/"]'),
      )
        .filter(e => e instanceof HTMLAnchorElement)
        .filter(a => a.dataset.gtmValue !== match?.pathname.groups?.user_id)
        .map(a => a.href);
    }
    return Array.from(
      document.querySelectorAll('a[data-gtm-value][href^="/artworks/"]'),
    )
      .filter(e => e instanceof HTMLAnchorElement)
      .filter(a => a.origin === location.origin)
      .map(a => a.href);
  }
  function ifRakuten(): string[] {
    if (!is('rakuten.co.jp')) return [];
    const coupon = new URLPattern({
      hostname: 'coupon.rakuten.co.jp',
      search: 'getkey=:getkey',
    });
    const campaign = new URLPattern({
      search: 'scid=wi_pym_cpn_list',
    });
    return Array.from(document.getElementsByTagName('a'))
      .filter(a => coupon.test(a.href) || campaign.test(a.href))
      .map(a => a.href);
  }
  function ifSteam(): string[] {
    const path = location.pathname.split('/');
    if (!(is('steampowered.com') || is('steamcommunity.com'))) return [];
    const segment = [
      'app',
      'bundle',
      'sub',
      'developer',
      'publisher',
      'franchise',
    ].find(s => path.indexOf(s) > -1);
    if (!segment) return [];
    const id = path.at(path.indexOf(segment) + 1);
    return id ? [`https://steamdb.info/${segment}/${id}/`] : [];
  }
  function ifYouTube(): string[] {
    if (!is('youtube.com')) return [];
    const url = new URL(location.href);
    if (url.hostname === 'www.youtube.com') {
      url.hostname = 'music.youtube.com';
      const videoId = extractYouTubeVideoId(url.href);
      if (videoId) {
        url.pathname = `/watch`;
        url.searchParams.set('v', videoId);
        return [url.href];
      }
      const playlistId = extractYouTubePlaylistId(url.href);
      if (playlistId) {
        url.pathname = `/playlist`;
        url.searchParams.set('list', playlistId);
        return [url.href];
      }
      return [url.href];
    } else if (url.hostname === 'music.youtube.com') {
      url.hostname = 'www.youtube.com';
      return [url.href];
    }
    return [];
  }
}
/**
 * Extract the Amazon ASIN from the current page.
 * @param {Document} document
 * @param {string} [href=location.href]
 * @returns {string | null}
 */
export function extractAmazonAsin(
  document: Document,
  href: string = location.href,
): string | null {
  const e = document.querySelector('input#rufus-view-context');
  if (e instanceof HTMLInputElement) {
    try {
      const asin = JSON.parse(e.value).asin;
      if (asin) return String(asin);
    } catch (e) {
      if (e instanceof Error) console.warn(e.message, e);
      else console.warn(e);
    }
  }

  const patterns = [
    new URLPattern({ pathname: '/dp/:asin' }),
    new URLPattern({ pathname: '/gp/product/:asin' }),
  ];
  for (const pattern of patterns) {
    const match = pattern.exec(href);
    const asin = match?.pathname.groups.asin;
    if (asin) return asin;
  }
  return null;
}
/**
 * Extract the YouTube video ID from the current page.
 * @param {string} [href=location.href]
 * @returns {string | null}
 */
export function extractYouTubeVideoId(
  href: string = location.href,
): string | null {
  const url = new URL(href);
  if (url.hostname === 'youtu.be') {
    const id = url.pathname.split('/').at(1);
    return id || null;
  }
  if (is('youtube.com')) {
    const path = url.pathname.split('/');
    if (path.at(1) === 'shorts') return path.at(2) || null;
    return url.searchParams.get('v') || null;
  }
  return null;
}
/**
 * Extract the YouTube playlist ID from the current page.
 * @param {string} [href=location.href]
 * @returns {string | null}
 */
export function extractYouTubePlaylistId(
  href: string = location.href,
): string | null {
  const url = new URL(href);
  if (!is('youtube.com')) return null;
  return url.searchParams.get('list');
}
/**
 * @param {string} value
 * @returns {string | null}
 */
export function toAmazon(value: string): string | null {
  if (!value) return null;
  const cleaned = value.trim().toUpperCase();
  return /^[A-Z0-9]{10}$/.test(cleaned)
    ? `https://www.amazon.co.jp/dp/${cleaned}`
    : null;
}
/**
 * @param {string} value
 * @returns {string | null}
 */
export function toKeepa(value: string): string | null {
  if (!value) return null;
  const cleaned = value.trim().toUpperCase();
  return /^[A-Z0-9]{10}$/.test(cleaned)
    ? `https://keepa.com/product/5-${cleaned}`
    : null;
}
/**
 * @param {string} value
 * @returns {string | null}
 */
export function toCalil(value: string): string | null {
  if (!value) return null;
  const cleaned = value.replaceAll(/[-\s]/g, '').toUpperCase();
  return /^\d{9}(?:\d|X)$|^\d{13}$/.test(cleaned)
    ? `https://calil.jp/book/${cleaned}`
    : null;
}
