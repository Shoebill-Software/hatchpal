const APP_LINK = /^hatchpal:\/\/+/i;

/** Turns `hatchpal://cradle/<id>` into `/cradle/<id>`. Null for home links and every other scheme. */
export function pathFromAppLink(url: string | null | undefined): string | null {
  if (!url || !APP_LINK.test(url)) return null;
  const path = url.replace(APP_LINK, '').replace(/^\/+/, '');
  return path.length === 0 || path.startsWith('?') || path.startsWith('#') ? null : `/${path}`;
}
