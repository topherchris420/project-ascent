/** The only parts of an address that say which public page this is. */
const PUBLIC_PARAMETERS = ['q', 'sort', 'page', 'dataset', 'parcel'];

/**
 * The address to hand to someone else. An address bar can also hold an invitation, a scenario or a scroll position;
 * naming what may be kept, rather than what must go, means a new private parameter is never shared by accident.
 */
export function shareableUrl(href: string) {
  const from = new URL(href);
  const to = new URL(from.pathname, from.origin);
  for (const name of PUBLIC_PARAMETERS) {
    const value = from.searchParams.get(name);
    if (value) to.searchParams.set(name, value);
  }
  return to.href;
}
