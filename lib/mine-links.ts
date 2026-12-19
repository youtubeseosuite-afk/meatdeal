// lib/mine-links.ts
// NY FIL: Husker kundens hemmelige forespørgsels-links i en cookie, så de kan findes igen fra samme browser.

import { cookies } from "next/headers";

const NAVN = "md_forespoergsler";
const MAKS = 10;

export async function hentMineLinks(): Promise<string[]> {
  const raw = (await cookies()).get(NAVN)?.value;
  if (!raw) return [];
  try {
    const liste = JSON.parse(raw);
    return Array.isArray(liste) ? liste.filter((t) => typeof t === "string").slice(0, MAKS) : [];
  } catch {
    return [];
  }
}

export async function gemMitLink(token: string) {
  const liste = [token, ...(await hentMineLinks()).filter((t) => t !== token)].slice(0, MAKS);
  (await cookies()).set(NAVN, JSON.stringify(liste), {
    httpOnly: true,
    sameSite: "lax",
    secure: true,
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
  });
}
