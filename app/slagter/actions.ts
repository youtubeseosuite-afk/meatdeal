// app/slagter/actions.ts
// NY FIL: Server action hvor slagteren sender et tilbud på en forespørgsel.

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function tekst(form: FormData, navn: string) {
  const v = form.get(navn);
  return typeof v === "string" ? v.trim() : "";
}

function tal(form: FormData, navn: string) {
  const v = tekst(form, navn);
  if (!v) return null;
  const n = Number(v.replace(",", "."));
  return Number.isFinite(n) ? n : null;
}

export async function givTilbud(form: FormData) {
  const requestId = tekst(form, "request_id");
  const butcherId = tekst(form, "butcher_id");
  const tilbage = (besked: string): never =>
    redirect(`/slagter/${requestId}?fejl=${encodeURIComponent(besked)}`);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/auth/login?next=/slagter/${requestId}`);

  const pris = tal(form, "price_total");
  const leverer = form.get("includes_delivery") === "on";
  const leveringspris = leverer ? tal(form, "delivery_fee") : null;
  const kanHente = tekst(form, "kan_hente") === "1";

  if (pris === null || pris < 0) tilbage("Skriv en pris");
  if (!leverer && !kanHente) tilbage("Kunden ønsker levering – sæt flueben i 'Jeg leverer'");
  if (leveringspris !== null && leveringspris < 0) tilbage("Leveringsprisen kan ikke være negativ");

  const { error } = await supabase.from("offers").insert({
    request_id: requestId,
    butcher_id: butcherId,
    price_total: pris,
    description: tekst(form, "description"),
    includes_delivery: leverer,
    delivery_fee: leveringspris,
    pickup_available: kanHente,
  });

  if (error) tilbage("Tilbuddet kunne ikke sendes. Måske er der lukket for tilbud.");

  redirect(`/slagter/${requestId}`);
}
