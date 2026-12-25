# Art host

The plain art files in `public/` are served from two places: the site itself, and a Cloudflare Worker named `wc3-gym-art` at `https://wc3-gym-art.wc3gym.workers.dev` (the art host). When `NEXT_PUBLIC_ART_ORIGIN` is set, production pages load these files from the art host. A request to the art host is free. The same request to the site counts as a Vercel CDN request, which is the Vercel meter closest to its limit.

## What loads from the art host

Only files that a component passes through `art()` in `src/lib/art.mjs`:

| Files | Folder in `public/` | Where |
| --- | --- | --- |
| Country flags | `flags/` | `Flag` |
| Race icons and crests | `factions/` | `Image`, for the files `src/lib/served-as-is.mjs` names |
| Game icons | `wc3-icons/` | `GameIcon`, `CampIcon`, `RoutePath` |
| Achievement glyphs | `achievementIcons/` | `AchievementIcon` (a CSS mask) |
| The leather and rivet textures | `keyart/` | `globals.css`, through two CSS variables set in `src/app/layout.tsx` |

Everything else loads from the site:

- Pictures that go through `/_next/image` (banners, key art, the logo). The art host cannot resize a picture.
- `/_next/static` (JS, CSS, fonts).
- The mine and building icons (`map-icons/`) and the minimaps (`maps/`) that `CreepMap` draws. `CreepMap` does not call `art()`.
- Team logos. In production they are uploads on Vercel Blob; the files in `team-logos/` are used on fixtures only.
- The icon addresses that `/api/icons` gives to the desktop overlay.

To move one more plain file, wrap its path: `src={art("/flags/de.svg")}`. With the variable unset, `art()` returns the path unchanged, so local builds and previews load everything from the site.

## How the two copies stay in step

1. `public/` on `main` is the source of truth. The art host holds a copy of the whole folder.
2. The `Deploy art to Cloudflare` workflow (`.github/workflows/deploy-art.yml`) uploads the folder after every push to `main` that changes `public/`, `cloudflare/art/` or the workflow file. It can also be started by hand from the Actions tab.
3. A new file that is not uploaded yet: the art host answers with a redirect to `https://warcraft-gym.com/<same path>`, and the browser loads the site's copy. So the site deploy and the upload can finish in either order.
4. A file changed in place: the art host serves the old bytes until the upload finishes. Browsers also keep art for a week (a day for `maps/` and `team-logos/`), on either host. Give a changed picture a new file name when the change must show at once.
5. A deleted file: the next upload removes it from the art host. A request for it then redirects to the site, which answers 404.
6. A failed upload: the art host keeps the previous copy. New files load through the redirect, and changed files stay old. The signal is a failed `Deploy art to Cloudflare` run. Fix the cause and run the workflow again.

`public/_headers` sets the cache times and `Access-Control-Allow-Origin: *` on the art host. `next.config.ts` sets the same cache times on the site. Change the two together. The achievement glyphs need the CORS header because a browser loads a CSS mask from another host only with it.

## The token

The workflow uploads with a Cloudflare account API token. There is one token and it has no production and staging variants, because only production reads the art host.

| Where | Name |
| --- | --- |
| Cloudflare, Wc3gym account, Manage Account, Account API Tokens | `wc3-gnl-website art deploy` |
| This repository, Settings, Secrets and variables, Actions, Repository secrets | `CLOUDFLARE_API_TOKEN` (the token) and `CLOUDFLARE_ACCOUNT_ID` (the account id, not a secret) |

- The token has one permission: Workers Scripts edit. It cannot read or write R2 buckets or KV stores.
- Cloudflare cannot limit a token to one Worker, so this token can change every Worker in the account.
- The token is not on Vercel. The site build does not use it.
- Do not reuse a token from another repository here, and do not add permissions to this one.
- To replace it: roll the token in Cloudflare, run `gh secret set CLOUDFLARE_API_TOKEN -R Warcraft-Gym/wc3-gnl-website` and paste the new value at the prompt, then start the workflow by hand.

`pnpm art:deploy` does the same upload from a checkout. It reads `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from the environment.

## Switch it on or off

Whether production uses the art host is decided by one Vercel variable. No code changes either way.

- **On:** set `NEXT_PUBLIC_ART_ORIGIN=https://wc3-gym-art.wc3gym.workers.dev` on the Vercel project for the Production target only, then redeploy production. The value is compiled into the pages, so it takes effect only with a new build.
- **Off:** delete the variable and redeploy production.

Do not set the variable for Preview or Development. A preview would then load art that its own branch may have changed from the copy made from `main`.

## Check it

The art host answers scripts:

```sh
curl -sI https://wc3-gym-art.wc3gym.workers.dev/flags/de.svg          # 200, cache-control of a week, access-control-allow-origin: *
curl -sI https://wc3-gym-art.wc3gym.workers.dev/flags/no-such.svg     # 302 to https://warcraft-gym.com/flags/no-such.svg
```

The site does not: Vercel answers `curl` and other scripts with a 429 challenge. Check the site in a browser. Open `/gnl/teams`, one build order and one creep route with the network panel open. With the variable on, the flags, race icons, game icons and the two textures come from the art host, and no request fails.

## Limits

- A visitor whose network blocks `workers.dev` addresses gets no flags, icons or textures while the variable is on. Pages still work. How many visitors this affects is not measured. A host name under `warcraft-gym.com` would need the DNS zone on Cloudflare; the zone is on Vercel.
- The redirect for a missing file always points at `https://warcraft-gym.com`, whatever site asked.
