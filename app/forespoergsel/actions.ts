// app/forespoergsel/actions.ts
// NY FIL: Server action der opretter en forespørgsel, slår postnummeret op og sender den ud til matchende slagtere.

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const REQUEST_TYPES = ["privat_fest", "erhverv", "fryserkoeb", "forening"] as const;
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
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login?next=/forespoergsel");

  const requestType = tekst(form, "request_type");
  const fulfilment = tekst(form, "fulfilment");
  const title = tekst(form, "title");
  const description = tekst(form, "description");
  const neededDate = tekst(form, "needed_date");
  const postnr = tekst(form, "postal_code");
  const address = tekst(form, "address");
  const persons = tal(form, "persons");
  const budgetMin = tal(form, "budget_min");
  const budgetMax = tal(form, "budget_max");
  const radius = tal(form, "pickup_radius_km") ?? 25;
  const meatTypes = form.getAll("meat_types").filter((v): v is string => typeof v === "string");

  if (!REQUEST_TYPES.includes(requestType as (typeof REQUEST_TYPES)[number])) fejl("Vælg hvad det skal bruges til");
  if (!FULFILMENT.includes(fulfilment as (typeof FULFILMENT)[number])) fejl("Vælg levering eller afhentning");
  if (!title) fejl("Skriv en kort overskrift");
  if (!neededDate) fejl("Vælg en dato");
  if (new Date(neededDate) < new Date(new Date().toDateString())) fejl("Datoen ligger i fortiden");
  if (!/^\d{4}$/.test(postnr)) fejl("Skriv et gyldigt postnummer");
  if (fulfilment !== "afhentning" && !address) fejl("Skriv din adresse, når du vil have leveret");
  if (budgetMin !== null && budgetMax !== null && budgetMax < budgetMin) fejl("Budget max skal være større end min");

  const { data: post } = await supabase
    .from("postnumre")
    .select("navn, lat, lng")
    .eq("postnr", postnr)
    .maybeSingle();

  if (!post) fejl("Vi dækker ikke det postnummer endnu – vi starter i Trekantområdet");

  const { data: request, error } = await supabase
    .from("requests")
    .insert({
      customer_id: user.id,
      request_type: requestType,
      title,
      description: description || null,
      persons,
      meat_types: meatTypes,
      budget_min: budgetMin,
      budget_max: budgetMax,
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

  const { data: antal, error: dispatchError } = await supabase.rpc("dispatch_request", {
    p_request_id: request.id,
  });

  if (dispatchError) fejl("Forespørgslen er gemt, men kunne ikke sendes ud. Kontakt os.");

  redirect(`/forespoergsel?sendt=${antal ?? 0}`);
}
