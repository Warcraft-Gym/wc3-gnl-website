import type { Metadata } from "next";
import { Container } from "@/components/ui/Container";
import { KeyArt } from "@/components/ui/KeyArt";
import Image from "@/components/ui/Image";
import { ButtonLink } from "@/components/ui/Button";
import { DiscordIcon } from "@/components/ui/DiscordIcon";
import { getUpcomingSeason } from "@/lib/api/gnl";
import { DISCORD_URL } from "@/lib/links";
import { pageMetadata } from "@/lib/share-metadata.mjs";

export const metadata: Metadata = pageMetadata({
  title: "Sign up for the GNL",
  description:
    "Join the next Gym Newbie League season: get drafted onto a team and play one best of three a week. Any skill level.",
  path: "/signup",
});

/** A plain day, as on the rules page; the dates are calendar days, so UTC keeps them. */
const day = (iso: string) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" });

/** A season's logo and calendar, by its name in the GNL app. The app holds no
 *  sign-up window or practice week, so they are written here; a season with
 *  none shows the title and the app's dates alone. */
/** `from` and `until` are its first and last day, to light the phase in progress. */
type Phase = { what: string; when: string; from: string; until: string };
const SEASONS: Record<string, { logo: string; timeline: Phase[] }> = {
  "Season 19": {
    logo: "/graphics/gnl-season-19.png",
    timeline: [
      { what: "Sign-ups", when: "19 – 31 Dec", from: "2026-12-19", until: "2026-12-31" },
      { what: "Teams picked", when: "By 3 Jan", from: "2027-01-01", until: "2027-01-03" },
      { what: "Practice week", when: "4 – 10 Jan", from: "2027-01-04", until: "2027-01-10" },
      { what: "Games", when: "11 Jan – 21 Feb", from: "2027-01-11", until: "2027-02-21" },
    ],
  },
};

export default async function SignupPage() {
  const season = await getUpcomingSeason();
  const extra = season ? SEASONS[season.name] : undefined;
  const dates = season?.startDate && season.endDate ? `${day(season.startDate)} – ${day(season.endDate)}` : null;

  const cta = !season ? (
    <ButtonLink href={DISCORD_URL} variant="discord" size="lg">
      <DiscordIcon size={22} /> Join the Discord
    </ButtonLink>
  ) : (
    <ButtonLink href={season.signupUrl} size="lg">
      Sign up
    </ButtonLink>
  );

  // The same look as the league section on the homepage, which links here
  return (
    <section className="keyart">
      <KeyArt
        src="/keyart/feature-orc-vs-human.webp"
        position="60% center"
        overlay="none"
        priority
        className="[mask-image:linear-gradient(90deg,transparent_0%,rgba(0,0,0,.5)_45%,black_100%)] opacity-55"
      />
      <Container className="relative z-10 py-[var(--wg-space-section)]">
        <div className="mx-auto max-w-3xl text-center">
          {/* The calendar below says it better where a season has one */}
          {extra ? null : (
            <p className="kicker justify-center">
              {season ? `${dates ? `Plays ${dates}` : "Coming soon"}, ${season.weeks ?? 5} weeks` : "GNL · Sign up"}
            </p>
          )}
          {/* The season's logo sits left of the title; stacked on a phone */}
          <div className="mt-6 flex flex-col items-center justify-center gap-5 sm:flex-row">
            {season && extra ? (
              <Image
                src={extra.logo}
                alt={`GNL ${season.name} logo`}
                width={1251}
                height={770}
                priority
                sizes="10rem"
                className="h-auto w-40 shrink-0 shadow-[0_12px_40px_rgba(0,0,0,.6)]"
              />
            ) : null}
            <h1 className={`text-[length:var(--wg-text-display)] [text-shadow:0_2px_24px_rgba(0,0,0,.8)] ${extra ? "sm:text-left" : ""}`}>
              {season ? (
                <>
                  Sign up for {/* The logo's purple (#5d3954), lightened to read on the dark ground */}<span className="block text-[1.22em] leading-[1.05] text-[#9a6290]">{season.name}</span>
                </>
              ) : (
                "Sign up for the GNL"
              )}
            </h1>
          </div>
          <p className="mt-5 text-lg text-muted">
            {season
              ? (
                  <>
                    Get drafted onto a team and play one best of three a week against someone at your level.
                    <br />
                    New or experienced, everyone is welcome.
                  </>
                )
              : "No season is taking sign-ups right now. Join the Discord to hear when the next one opens."}
          </p>
        </div>

        {extra ? <Timeline phases={extra.timeline} /> : null}

        <div className="mt-10 flex flex-wrap justify-center gap-3">
          {cta}
          <ButtonLink href="/gnl/about" variant="outline" size="lg">
            Learn more about the GNL
          </ButtonLink>
        </div>

      </Container>
    </section>
  );
}

/** The season's calendar as a row of gold markers on one line; the first phase
 *  not yet over is lit, the ones before it fade. Stacks on a phone. */
function Timeline({ phases }: { phases: Phase[] }) {
  // shortcut: the page is rendered at most hourly, so the lit phase can trail midnight by an hour
  const today = new Date().toISOString().slice(0, 10);
  const now = phases.findIndex((p) => p.until >= today);
  return (
    <ol className="relative mx-auto mt-12 grid max-w-4xl gap-8 sm:grid-cols-4 sm:gap-4">
      {/* The line runs between the first and last marker, fading at both ends */}
      <span
        aria-hidden
        className="absolute inset-x-[12.5%] top-[13px] hidden h-px bg-[linear-gradient(90deg,transparent,var(--wg-gold)_15%,var(--wg-gold)_85%,transparent)] opacity-60 sm:block"
      />
      {phases.map((p, i) => {
        const lit = i === now;
        const past = now === -1 || i < now;
        return (
          <li key={p.what} className={`relative flex flex-col items-center text-center ${past ? "opacity-45" : ""}`}>
            <span
              aria-hidden
              className={`grid size-[27px] rotate-45 place-items-center border border-gold ${
                lit ? "bg-gold shadow-[0_0_28px_6px_rgba(232,185,74,.45)]" : "bg-bg-deep"
              }`}
            >
              <span className={`size-2 ${lit ? "bg-bg-deep" : "bg-gold/70"}`} />
            </span>
            <span className="kicker mt-5">{p.what}</span>
            <span className="mt-1 font-display text-lg font-bold text-fg [text-shadow:0_2px_16px_rgba(0,0,0,.9)]">
              {p.when}
            </span>
            {lit ? (
              <span className="mt-2 text-[0.65rem] font-bold uppercase tracking-[0.2em] text-gold">
                {p.from <= today ? "Now" : "Next"}
              </span>
            ) : null}
          </li>
        );
      })}
    </ol>
  );
}
