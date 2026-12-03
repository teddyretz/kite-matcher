import type { Metadata } from "next";
import { IBM_Plex_Mono, Inter } from "next/font/google";
import { Analytics } from "@vercel/analytics/next";
import { SITE_URL } from "@/lib/seo";
import "./globals.css";

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

const plexMono = IBM_Plex_Mono({
  subsets: ["latin"],
  variable: "--font-plex-mono",
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: {
    default: "FindMyKite | Kite Specs, Sizing & Independent Reviews",
    template: "%s | FindMyKite",
  },
  description:
    "Match kites by discipline, bar system, wind range, and rider weight, with review sources labeled by commercial tie and zero sponsored rankings.",
  openGraph: {
    type: "website",
    siteName: "FindMyKite",
    url: SITE_URL,
  },
  twitter: { card: "summary_large_image" },
  ...(process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION
    ? {
        verification: {
          google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
        },
      }
    : {}),
};

const themeInitScript = `
(function() {
  try {
    var stored = localStorage.getItem('fmk-theme');
    var theme = stored === 'light' ? 'light' : 'dark';
    var root = document.documentElement;
    root.dataset.theme = theme;
    root.classList.toggle('dark', theme === 'dark');
    root.classList.toggle('light', theme === 'light');
  } catch (e) {
    var root = document.documentElement;
    root.dataset.theme = 'dark';
    root.classList.add('dark');
    root.classList.remove('light');
  }
})();
`;

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark" data-theme="dark" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInitScript }} />
      </head>
      <body
        className={`${inter.variable} ${plexMono.variable} min-h-screen bg-background font-sans text-foreground antialiased`}
      >
        {children}
        <Analytics />
      </body>
    </html>
  );
}
