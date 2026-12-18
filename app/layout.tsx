// app/layout.tsx
// NY FIL: Rodlayout for hele MeatDeal-appen.

import type { Metadata } from "next";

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
