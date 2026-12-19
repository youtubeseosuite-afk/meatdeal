// app/layout.tsx
// OPDATERET: Viser Topbar (logo, links og tællere for nye ting) på alle sider.

import type { Metadata } from "next";
import Topbar from "@/components/Topbar";
import "./globals.css";

export const metadata: Metadata = {
  title: "MeatDeal – få tilbud fra lokale slagtere",
  description: "Beskriv hvad du skal bruge, og få tilbud fra slagtere i nærheden.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="da">
      <body>
        <Topbar />
        {children}
      </body>
    </html>
  );
}
