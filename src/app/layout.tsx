import type { Metadata, Viewport } from "next";
import type { CSSProperties } from "react";
import { Cinzel, Lato, JetBrains_Mono } from "next/font/google";
import "./globals.css";
import { GoogleAnalytics } from "@/components/analytics/GoogleAnalytics";
import { ConsentBanner } from "@/components/analytics/ConsentBanner";
import { GA_ENABLED } from "@/lib/analytics";
import { JsonLd } from "@/components/seo/JsonLd";
import { organizationJsonLd, websiteJsonLd } from "@/lib/seo";
import { SITE_DESCRIPTION, SITE_NAME, SITE_TAGLINE, SITE_URL } from "@/lib/site";
import { OPEN_GRAPH_DEFAULTS, TWITTER_DEFAULTS } from "@/lib/share-metadata.mjs";
import { art } from "@/lib/art.mjs";

// Cinzel is the closest open face to Friz Quadrata (the Warcraft display
// type); Lato is what the official site uses for body copy.
const display = Cinzel({
  variable: "--font-display",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "600", "700", "800"],
});

const sans = Lato({
  variable: "--font-sans",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "700"],
});

const mono = JetBrains_Mono({
  variable: "--font-mono",
  subsets: ["latin"],
  display: "swap",
  weight: ["400", "500", "700"],
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: `${SITE_NAME}: ${SITE_TAGLINE}`,
    template: `%s · ${SITE_NAME}`,
  },
  description: SITE_DESCRIPTION,
  applicationName: SITE_NAME,
  keywords: [
    "Warcraft 3",
    "Warcraft III",
    "Warcraft 3 Reforged",
    "build orders",
    "guides",
    "beginner guide",
    "Gym Newbie League",
    "GNL",
    "W3Champions",
    "Human",
    "Orc",
    "Night Elf",
    "Undead",
  ],
  // The home page's own preview. Every other page replaces these objects
  // through pageMetadata (src/lib/share-metadata.mjs), which keeps the same
  // defaults. No twitter image: Next copies og:image into twitter:image, so X
  // shows the same card as everyone else.
  openGraph: {
    ...OPEN_GRAPH_DEFAULTS,
    title: `${SITE_NAME}: ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
    url: "/",
  },
  twitter: {
    ...TWITTER_DEFAULTS,
    title: `${SITE_NAME}: ${SITE_TAGLINE}`,
    description: SITE_DESCRIPTION,
  },
  alternates: { canonical: "/" },
  robots: {
    index: true,
    follow: true,
    googleBot: { index: true, follow: true, "max-image-preview": "large", "max-snippet": -1, "max-video-preview": -1 },
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: "#0b0a09",
  colorScheme: "dark",
};

/** The two textures `globals.css` paints on every page, from the art host (CSS cannot read env vars). */
const ART_BACKGROUNDS = {
  "--art-leather": `url(${art("/keyart/leather_bg.webp")})`,
  "--art-rivets": `url(${art("/keyart/section_divider.avif")})`,
} as CSSProperties;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    // `data-scroll-behavior="smooth"`: Next 16 sets `scroll-behavior: auto` while it navigates, so a new
    // page starts at its top instead of smooth-scrolling there with its sticky map and stop list sliding.
    <html
      lang="en"
      data-scroll-behavior="smooth"
      className={`${display.variable} ${sans.variable} ${mono.variable} h-full antialiased`}
      style={ART_BACKGROUNDS}
    >
      <body className="min-h-full">
        {/* Keyboard users jump past the header straight to <main id="main">,
            rendered by the (site) layout. Hidden until it takes focus. */}
        <a
          href="#main"
          className="sr-only z-50 rounded bg-surface px-4 py-2 font-display text-sm font-bold uppercase tracking-wider text-gold focus:not-sr-only focus:fixed focus:left-4 focus:top-4"
        >
          Skip to content
        </a>
        <JsonLd data={organizationJsonLd()} />
        <JsonLd data={websiteJsonLd()} />
        {children}
        <GoogleAnalytics />
        <ConsentBanner enabled={GA_ENABLED} />
      </body>
    </html>
  );
}
