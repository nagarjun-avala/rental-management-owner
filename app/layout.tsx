import type { Metadata } from "next";
import "./globals.css";
import { Providers } from "./providers";
import { themeScript } from "@/components/theme";

export const metadata: Metadata = {
  title: { default: "HomeLedger for owners", template: "%s · HomeLedger Owner" },
  description: "List homes, screen tenants, sign leases, collect rent and run maintenance.",
  robots: { index: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-IN" className="glass" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        {/* eslint-disable-next-line @next/next/no-page-custom-font */}
        <link href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap" rel="stylesheet" />
      </head>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
