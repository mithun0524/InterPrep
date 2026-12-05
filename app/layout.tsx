import { Toaster } from "sonner";
import type { Metadata } from "next";
import { Oswald, Inter, IBM_Plex_Mono } from "next/font/google";

import "./globals.css";

const oswald = Oswald({
  variable: "--font-oswald",
  subsets: ["latin"],
  weight: ["300", "400", "500"],
});
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
});
const plexMono = IBM_Plex_Mono({
  variable: "--font-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500"],
});

export const metadata: Metadata = {
  title: "Candor · AI interview practice",
  description:
    "An AI interviewer you talk to out loud. Real follow-ups, honest feedback.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body
        className={`${oswald.variable} ${inter.variable} ${plexMono.variable} font-sans antialiased`}
      >
        {children}

        <Toaster />
      </body>
    </html>
  );
}
