// app/forespoergsel/actions.ts
// OPDATERET: Ingen login – forespørgslen oprettes via create_request og kunden sendes til sit hemmelige link /f/[token].

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { gemMitLink } from "@/lib/mine-links";

const FULFILMENT = ["levering", "afhentning", "begge"] as const;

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

function fejl(besked: string): never {
  redirect(`/forespoergsel?fejl=${encodeURIComponent(besked)}`);
}

export async function opretForespoergsel(form: FormData) {
  const fulfilment = tekst(form, "fulfilment");
  const neededDate = tekst(form, "needed_date");
  const postnr = tekst(form, "postal_code");
  const address = tekst(form, "address");

  const items = [...form.entries()]
    .filter(([k]) => k.startsWith("antal_"))
    .map(([k, v]) => ({ product_id: k.slice(6), quantity: Number(String(v).replace(",", ".")) }))
    .filter((i) => Number.isFinite(i.quantity) && i.quantity > 0);

  if (items.length === 0) fejl("Vælg mindst ét produkt og antal");
  if (!FULFILMENT.includes(fulfilment as (typeof FULFILMENT)[number])) fejl("Vælg levering eller afhentning");
  if (!neededDate) fejl("Vælg en dato");
  if (!/^\d{4}$/.test(postnr)) fejl("Skriv et gyldigt postnummer");
  if (fulfilment === "levering" && !address) fejl("Skriv din adresse, når du vil have leveret");

  const supabase = await createClient();

  const { data: post } = await supabase.from("postnumre").select("postnr").eq("postnr", postnr).maybeSingle();
  if (!post) fejl("Vi dækker ikke det postnummer endnu – vi starter i Trekantområdet");

  const { data, error } = await supabase.rpc("create_request", {
    p: {
      needed_date: neededDate,
      fulfilment,
      pickup_radius_km: tal(form, "pickup_radius_km") ?? 25,
      postal_code: postnr,
      address,
      description: tekst(form, "description"),
      items,
    },
  });

  if (error || !data?.token) fejl("Forespørgslen kunne ikke sendes. Tjek felterne og prøv igen.");

  await gemMitLink(data.token);
  redirect(`/f/${data.token}?ny=1`);
}
