// app/layout.tsx
// OPDATERET: Importerer globals.css (Tailwind).

import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "MeatDeal – få tilbud fra lokale slagtere",
  description: "Beskriv hvad du skal bruge, og få tilbud fra slagtere i nærheden.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="da">
      <body>{children}</body>
    </html>
  );
}
