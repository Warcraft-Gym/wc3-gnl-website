import { DiscordIcon } from "@/components/ui/DiscordIcon";
import { Container } from "@/components/ui/Container";
import { ButtonLink } from "@/components/ui/Button";
import { KeyArt } from "@/components/ui/KeyArt";
import { DISCORD_URL } from "@/lib/links";
import type { UpcomingSeason } from "@/lib/api/gnl";

/** Full-bleed, centred hero in the style of the official Reforged page:
 *  gold-foil title lockup → serif headline → grey kicker → gold CTA →
 *  small note. Painted atmosphere comes from `.keyart`. */
/** `signup` is the GNL season coming up, for its line and button; null shows neither. */
export function Hero({ signup }: { signup: UpcomingSeason | null }) {

  return (
    <section className="keyart grain -mt-[var(--wg-header-h)] overflow-hidden">
      {/* Masthead key art. The composition has its light in the centre, so
          the lockup sits on it directly; a soft vignette keeps the copy legible. */}
      <KeyArt src="/keyart/hero-masthead.webp" position="center 30%" priority overlay="none" />
      <div
        aria-hidden
        className="pointer-events-none absolute inset-0 z-[1]"
        style={{
          backgroundImage:
            "radial-gradient(58rem 38rem at 50% 48%, rgba(0,0,0,.72), rgba(0,0,0,.25) 55%, transparent 75%)," +
            "linear-gradient(180deg, rgba(0,0,0,.7) 0%, rgba(0,0,0,0) 24%, rgba(0,0,0,0) 68%, rgba(0,0,0,.95) 100%)",
        }}
      />

      <Container className="relative z-10 flex min-h-[100svh] flex-col items-center justify-center pb-20 pt-[calc(var(--wg-header-h)+4rem)] text-center sm:pb-24">
        {/* Title lockup, small "WARCRAFT III" over a big "GYM", like the
            game logo's small "III" / big "REFORGED" hierarchy */}
        <p className="font-display text-[clamp(1.6rem,0.8rem+3.4vw,3.25rem)] font-bold uppercase leading-none tracking-[0.16em] text-foil">
          Warcraft III
        </p>
        <p className="mt-1 font-display text-[clamp(3.25rem,1rem+7.5vw,7rem)] font-extrabold uppercase leading-none tracking-[0.18em] text-foil">
          Gym
        </p>

        <h1 className="mt-8 max-w-3xl text-[length:var(--wg-text-hero)] font-semibold text-fg [text-shadow:0_3px_28px_rgba(0,0,0,.85)]">
          <span className="inline-flex flex-wrap justify-center gap-x-[0.9em] gap-y-1">
            <span>Learn</span>
            <span>Compete</span>
            <span>Belong</span>
          </span>
        </h1>

        <p className="mt-5 text-[1.1rem] font-normal uppercase tracking-[0.18em] text-muted sm:text-[1.25rem]">
          Free guides · Coaching · Community events
        </p>

        <div className="mt-9 flex flex-wrap items-center justify-center gap-3">
          <ButtonLink href="/learn" size="lg">
            Start Learning
          </ButtonLink>
          <ButtonLink href={DISCORD_URL} variant="discord" size="lg">
            <DiscordIcon size={22} /> Join the Discord
          </ButtonLink>
        </div>
        {signup ? (
          <>
            <p className="mt-8 max-w-md text-muted [text-shadow:0_2px_16px_rgba(0,0,0,.9)]">
              GNL {signup.name}
              {signup.startDate
                ? ` starts ${new Date(signup.startDate).toLocaleDateString("en-GB", { day: "numeric", month: "long", timeZone: "UTC" })}`
                : " is coming"}
              . Sign up now!
            </p>
            <ButtonLink href="/signup" variant="outline" size="lg" className="mt-4">
              Sign up for {signup.name}
            </ButtonLink>
          </>
        ) : null}

        <p className="mt-12 text-sm text-muted">
          Guides for every race · A league for every level
        </p>
      </Container>
    </section>
  );
}
