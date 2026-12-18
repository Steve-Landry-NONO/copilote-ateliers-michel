import type { Metadata } from "next";
import "./globals.css";
import "./v9.css";
import "./finition.css";

export const metadata: Metadata = {
  title: "Ma journée · Ateliers Michel",
  description: "Du relevé au devis — espace commercial des Ateliers Michel",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="fr">
      <head><meta name="robots" content="noindex,nofollow" /></head>
      <body>{children}</body>
    </html>
  );
}
