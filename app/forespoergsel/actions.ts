// app/forespoergsel/actions.ts
// OPDATERET: Varelinjer i kg eller stk (kolonnen hedder nu quantity). Overskrift laves automatisk.

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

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

function antalTekst(antal: number, unit: string) {
  return `${antal.toLocaleString("da-DK")} ${unit}`;
}

export async function opretForespoergsel(form: FormData) {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login?next=/forespoergsel");

  const fulfilment = tekst(form, "fulfilment");
  const description = tekst(form, "description");
  const neededDate = tekst(form, "needed_date");
  const postnr = tekst(form, "postal_code");
  const address = tekst(form, "address");
  const radius = tal(form, "pickup_radius_km") ?? 25;

  // Varelinjer
  const { data: produkter } = await supabase
    .from("products")
    .select("id, name, unit")
    .eq("active", true)
    .order("sort_order");

  const linjer = (produkter ?? [])
    .map((p) => ({ ...p, antal: tal(form, `antal_${p.id}`) ?? 0 }))
    .filter((p) => p.antal > 0 && p.antal <= 100 && (p.unit !== "stk" || Number.isInteger(p.antal)));

  if (linjer.length === 0) fejl("Vælg mindst ét produkt og antal");
  if (!FULFILMENT.includes(fulfilment as (typeof FULFILMENT)[number])) fejl("Vælg levering eller afhentning");
  if (!neededDate) fejl("Vælg en dato");
  if (new Date(neededDate) < new Date(new Date().toDateString())) fejl("Datoen ligger i fortiden");
  if (!/^\d{4}$/.test(postnr)) fejl("Skriv et gyldigt postnummer");
  if (fulfilment === "levering" && !address) fejl("Skriv din adresse, når du vil have leveret");

  const { data: post } = await supabase
    .from("postnumre")
    .select("navn, lat, lng")
    .eq("postnr", postnr)
    .maybeSingle();

  if (!post) fejl("Vi dækker ikke det postnummer endnu – vi starter i Trekantområdet");

  const title = linjer.map((l) => `${l.name} ${antalTekst(l.antal, l.unit)}`).join(", ");

  const { data: request, error } = await supabase
    .from("requests")
    .insert({
      customer_id: user.id,
      title,
      description: description || null,
      needed_date: neededDate,
      fulfilment,
      pickup_radius_km: Math.min(Math.max(Math.round(radius), 1), 150),
      address: address || null,
      postal_code: postnr,
      city: post.navn,
      location: `SRID=4326;POINT(${post.lng} ${post.lat})`,
    })
    .select("id")
    .single();

  if (error || !request) fejl("Forespørgslen kunne ikke gemmes. Prøv igen.");

  const { error: itemsError } = await supabase.from("request_items").insert(
    linjer.map((l) => ({ request_id: request.id, product_id: l.id, quantity: l.antal }))
  );

  if (itemsError) {
    await supabase.from("requests").update({ status: "annulleret" }).eq("id", request.id);
    fejl("Produkterne kunne ikke gemmes. Prøv igen.");
  }

  const { data: antal, error: dispatchError } = await supabase.rpc("dispatch_request", {
    p_request_id: request.id,
  });

  if (dispatchError) fejl("Forespørgslen er gemt, men kunne ikke sendes ud. Kontakt os.");

  redirect(`/forespoergsel?sendt=${antal ?? 0}`);
}
