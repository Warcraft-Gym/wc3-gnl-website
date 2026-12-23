/**
 * The address a browser loads a plain `public/` file from.
 *
 * In production `NEXT_PUBLIC_ART_ORIGIN` names the copy of `public/` on
 * Cloudflare (`cloudflare/art/`), where requests are free, so the flags, race
 * icons and game icons stop counting as Vercel CDN requests. Unset (local,
 * previews) the file loads from the site itself. Pictures that go through
 * `/_next/image` keep their site path: Cloudflare's copy does not resize.
 * Plain JS so `node --test` can import it.
 */

const ORIGIN = process.env.NEXT_PUBLIC_ART_ORIGIN ?? "";

/** `path` (starting with `/`) on the art host. */
export function art(path) {
  return ORIGIN + path;
}
