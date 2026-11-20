/**
 * The same-origin path to return to after an OAuth consent screen. A pathname
 * can start with `//host`, which browsers treat as protocol-relative, so the
 * reduced path is re-parsed to prove it still resolves to our origin. Shared by
 * every provider's link flow, which has the same open-redirect exposure.
 */
export function getSafeCallbackPath(callbackURL: string, publicOrigin: string) {
  try {
    const url = new URL(callbackURL, publicOrigin);
    const path = `${url.pathname}${url.search}${url.hash}`;
    if (url.origin !== publicOrigin) return "/";
    if (new URL(path, publicOrigin).origin !== publicOrigin) return "/";
    return path;
  } catch {
    return "/";
  }
}
