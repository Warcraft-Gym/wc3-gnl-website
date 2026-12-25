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
2. The `Deploy art to Cloudflare` workflow (`.github/workflows/deploy-art.yml`) uploads the folder after every push to `main` that changes `public/`, `cloudflare/art/` or the workflow file. It can also be started by hand from the Actions tab. It always uploads `main`: a run started from another branch does nothing, and a re-run of an old run uploads the newest `main`.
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
| This repository, Settings, Environments, `art-host`, Environment secrets | `CLOUDFLARE_API_TOKEN` (the token) and `CLOUDFLARE_ACCOUNT_ID` (the account id) |

- Give the token one permission, Workers Scripts edit, and nothing else.
- Keep the two secrets in the `art-host` environment, not in the repository secrets, and keep that environment limited to the `main` branch. The workflow's deploy job names the environment.
- The token does not go on Vercel: the site build does not use it.
- Do not reuse a token from another repository here.
- To replace it: roll the token in Cloudflare, run `gh secret set CLOUDFLARE_API_TOKEN --env art-host -R Warcraft-Gym/wc3-gnl-website` and paste the new value at the prompt, then start the workflow by hand.

`pnpm art:deploy` does the same upload from a checkout. It uploads the files of that checkout as they are, so run it only from a clean checkout of the newest `main`. It reads `CLOUDFLARE_API_TOKEN` and `CLOUDFLARE_ACCOUNT_ID` from the environment.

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

## Why Workers static assets and not R2

Decided 2026-12-23. The goal is fewer Vercel CDN requests at no cost. R2 cannot serve public files for this domain while the domain's DNS is on Vercel. The quotes are from Cloudflare's and Vercel's docs, read on 2026-12-25.

- **R2 on a custom domain needs the DNS zone on Cloudflare.** "The domain being used must have been added as a zone in the same account as the R2 bucket." ([R2 public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/)) `warcraft-gym.com` uses Vercel's nameservers. Keeping the DNS elsewhere needs a partial setup, which is "only available to customers on a Business or Enterprise plan" ([partial setup](https://developers.cloudflare.com/dns/zone-setups/partial-setup/)).
- **R2 on its `r2.dev` address is not for production.** "This endpoint is intended for non-production traffic." It is rate-limited, and caching is not available on it ([R2 public buckets](https://developers.cloudflare.com/r2/buckets/public-buckets/), [R2 limits](https://developers.cloudflare.com/r2/platform/limits/)).
- **A Worker that reads from R2 has a hard daily cap.** Every request would run Worker code. "Accounts on the Workers Free plan have a daily request limit of 100,000 requests", and past it "Cloudflare returns Error 1027" ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/)). The limit belongs to the account, which runs other Workers too.
- **Workers static assets are free, have no cap and need no DNS change.** "Requests to static assets are free and unlimited." ([Workers pricing](https://developers.cloudflare.com/workers/platform/pricing/)) A matching file is served "without invoking Worker code" ([static assets](https://developers.cloudflare.com/workers/static-assets/)), so the cap above counts only the redirect for a missing file. The Free limits are 20,000 files and 25 MiB a file ([Workers limits](https://developers.cloudflare.com/workers/platform/limits/)).

Price is not the difference: R2's free tier would also cover these files ([R2 pricing](https://developers.cloudflare.com/r2/pricing/)). The difference is how the files can be served.

Moving the DNS to Cloudflare would allow a host name under `warcraft-gym.com` for the art host, and R2 for uploaded files such as team logos. The site would stay on Vercel: "If you only need Cloudflare for DNS, add your domain to Vercel and use the records shown in Settings > Domains." ([Vercel, reverse proxy](https://vercel.com/docs/security/reverse-proxy)) The move changes the nameservers of the whole domain, so every record of the zone must be made again. After it, the art host changes with one variable.

## Limits

- The art host is a `workers.dev` address. Cloudflare says: "It's recommended to run production Workers on a Workers route or custom domain, rather than on your `workers.dev` subdomain." ([workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/)) A custom domain needs "An active Cloudflare zone" ([custom domains](https://developers.cloudflare.com/workers/configuration/routing/custom-domains/)). The `workers.dev` address is accepted because these files are decoration: if the host fails, pages still work, and one variable switches it off.
- A visitor whose network blocks `workers.dev` addresses gets no flags, icons or textures while the variable is on. Pages still work. How many visitors this affects is not measured.
- The redirect for a missing file always points at `https://warcraft-gym.com`, whatever site asked.
