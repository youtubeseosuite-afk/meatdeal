// app/slagter/[id]/page.tsx
// OPDATERET: Markerer også svar på eget tilbud (valgt/afvist) som set.

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { givTilbud } from "../actions";

const felt = "mt-1 w-full rounded-md border border-gray-300 p-2";

function antalTekst(antal: number, unit: string) {
  return `${Number(antal).toLocaleString("da-DK")} ${unit}`;
}

export default async function SlagterForespoergsel({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ fejl?: string }>;
}) {
  const { id } = await params;
  const { fejl } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect(`/auth/login?next=/slagter/${id}`);

  const { data: butikker } = await supabase
    .from("butchers")
    .select("id, name, offers_delivery, delivery_fee")
    .eq("owner_id", user.id);
  const ids = (butikker ?? []).map((b) => b.id);
  if (ids.length === 0) notFound();

  const { data: modtager } = await supabase
    .from("request_recipients")
    .select("butcher_id, match_type, distance_km, viewed_at")
    .eq("request_id", id)
    .in("butcher_id", ids)
    .maybeSingle();
  if (!modtager) notFound();

  const butik = butikker!.find((b) => b.id === modtager.butcher_id)!;

  const [{ data: r }, { data: linjer }, { data: mitTilbud }] = await Promise.all([
    supabase
      .from("requests")
      .select("title, description, needed_date, fulfilment, city, postal_code, status, offer_deadline")
      .eq("id", id)
      .single(),
    supabase.from("request_items").select("quantity, products(name, unit, sort_order)").eq("request_id", id),
    supabase
      .from("offers")
      .select("price_total, description, includes_delivery, delivery_fee, status")
      .eq("request_id", id)
      .eq("butcher_id", modtager.butcher_id)
      .maybeSingle(),
  ]);
  if (!r) notFound();

  if (!modtager.viewed_at) {
    await supabase
      .from("request_recipients")
      .update({ viewed_at: new Date().toISOString() })
      .eq("request_id", id)
      .eq("butcher_id", modtager.butcher_id);
  }

  await supabase.rpc("mark_offer_seen", { p_request_id: id });

  const varer = (linjer ?? [])
    .map((l) => ({ quantity: l.quantity, p: Array.isArray(l.products) ? l.products[0] : l.products }))
    .filter((l) => l.p)
    .sort((a, b) => a.p!.sort_order - b.p!.sort_order);

  const kanLevere = modtager.match_type === "levering" || modtager.match_type === "begge";
  const kanHente = modtager.match_type === "afhentning" || modtager.match_type === "begge";
  const aaben = r.status === "aaben" && new Date(r.offer_deadline) > new Date();

  return (
    <main className="mx-auto max-w-xl p-6">
      <Link href="/slagter" className="text-sm text-brand underline">
        ← Alle forespørgsler
      </Link>

      <h1 className="mt-3 text-2xl font-bold">Forespørgsel</h1>
      <p className="mt-1 text-gray-600">
        Skal bruges{" "}
        {new Date(r.needed_date).toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long" })} ·{" "}
        {r.postal_code} {r.city} · {Number(modtager.distance_km).toLocaleString("da-DK")} km fra {butik.name}
      </p>

      <ul className="mt-4 divide-y divide-gray-200 rounded-lg border border-gray-300">
        {varer.map((v) => (
          <li key={v.p!.name} className="flex justify-between p-3">
            <span>{v.p!.name}</span>
            <span className="font-medium tabular-nums">{antalTekst(v.quantity, v.p!.unit)}</span>
          </li>
        ))}
      </ul>

      {r.description && <p className="mt-3 rounded-md bg-gray-50 p-3 text-sm">Bemærkning: {r.description}</p>}

      <p className="mt-3 text-sm">
        Kunden ønsker:{" "}
        <strong>
          {kanLevere && kanHente ? "levering eller afhentning" : kanLevere ? "levering" : "afhentning i din butik"}
        </strong>
      </p>

      {mitTilbud ? (
        <div className="mt-6 rounded-lg border border-green-600 bg-green-50 p-4">
          <p className="font-medium">Dit tilbud: {Number(mitTilbud.price_total).toLocaleString("da-DK")} kr.</p>
          {mitTilbud.includes_delivery && (
            <p className="text-sm">
              Inkl. levering
              {mitTilbud.delivery_fee ? ` (${Number(mitTilbud.delivery_fee).toLocaleString("da-DK")} kr.)` : ""}
            </p>
          )}
          {mitTilbud.description && <p className="mt-1 text-sm">{mitTilbud.description}</p>}
          <p className="mt-2 text-sm text-gray-600">
            {mitTilbud.status === "valgt"
              ? "Kunden har valgt dit tilbud."
              : mitTilbud.status === "afvist"
                ? "Kunden valgte et andet tilbud."
                : "Venter på kundens svar."}
          </p>
        </div>
      ) : aaben ? (
        <form action={givTilbud} className="mt-6 space-y-4 rounded-lg border border-gray-300 p-4">
          <h2 className="font-semibold">Giv tilbud</h2>
          {fejl && <p className="rounded-md bg-red-100 p-3 text-brand-dark">{fejl}</p>}

          <input type="hidden" name="request_id" value={id} />
          <input type="hidden" name="butcher_id" value={modtager.butcher_id} />
          <input type="hidden" name="kan_hente" value={kanHente ? "1" : "0"} />

          <div>
            <label htmlFor="price_total" className="block text-sm font-medium">Pris i alt for varerne (kr.)</label>
            <input id="price_total" name="price_total" type="number" min={0} step={1} required className={felt} />
          </div>

          {kanLevere && (
            <div className="grid grid-cols-2 items-end gap-4">
              <label className="flex items-center gap-2 text-sm">
                <input type="checkbox" name="includes_delivery" defaultChecked={!kanHente} className="accent-brand" />
                Jeg leverer
              </label>
              <div>
                <label htmlFor="delivery_fee" className="block text-sm font-medium">Leveringspris (kr.)</label>
                <input
                  id="delivery_fee"
                  name="delivery_fee"
                  type="number"
                  min={0}
                  step={1}
                  defaultValue={butik.delivery_fee ?? ""}
                  className={felt}
                />
              </div>
            </div>
          )}

          <div>
            <label htmlFor="description" className="block text-sm font-medium">Besked til kunden (valgfrit)</label>
            <input id="description" name="description" maxLength={200} placeholder="F.eks. dansk friland, klar fra kl. 10" className={felt} />
          </div>

          <button type="submit" className="w-full rounded-lg bg-brand p-3 font-semibold text-white hover:bg-brand-dark">
            Send tilbud
          </button>
        </form>
      ) : (
        <p className="mt-6 rounded-md bg-gray-100 p-3 text-sm">Der er lukket for tilbud på denne forespørgsel.</p>
      )}
    </main>
  );
}
