// app/mine/[id]/page.tsx
// OPDATERET: Markerer tilbuddene som set, når kunden åbner siden (nulstiller tælleren).

import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { annullerForespoergsel, vaelgTilbud } from "../actions";

type Butik = { name: string; address: string; postal_code: string; city: string; phone: string | null; email: string | null };

function kr(n: number | null) {
  return `${Number(n ?? 0).toLocaleString("da-DK")} kr.`;
}

export default async function MinForespoergsel({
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
  if (!user) redirect(`/auth/login?next=/mine/${id}`);

  const [{ data: r }, { data: linjer }, { data: tilbud }] = await Promise.all([
    supabase
      .from("requests")
      .select("title, description, needed_date, fulfilment, status, offer_deadline, chosen_offer_id")
      .eq("id", id)
      .eq("customer_id", user.id)
      .maybeSingle(),
    supabase.from("request_items").select("quantity, products(name, unit, sort_order)").eq("request_id", id),
    supabase
      .from("offers")
      .select(
        "id, price_total, description, includes_delivery, delivery_fee, pickup_available, status, butchers(name, address, postal_code, city, phone, email)"
      )
      .eq("request_id", id)
      .neq("status", "trukket_tilbage")
      .order("price_total"),
  ]);
  if (!r) notFound();

  await supabase.from("requests").update({ offers_seen_at: new Date().toISOString() }).eq("id", id).eq("customer_id", user.id);

  const varer = (linjer ?? [])
    .map((l) => ({ quantity: l.quantity, p: Array.isArray(l.products) ? l.products[0] : l.products }))
    .filter((l) => l.p)
    .sort((a, b) => a.p!.sort_order - b.p!.sort_order);

  const kanVaelge = r.status === "aaben" || r.status === "fuld";
  const valgt = (tilbud ?? []).find((t) => t.id === r.chosen_offer_id);
  const valgtButik = valgt ? ((Array.isArray(valgt.butchers) ? valgt.butchers[0] : valgt.butchers) as Butik) : null;

  return (
    <main className="mx-auto max-w-xl p-6">
      <Link href="/mine" className="text-sm text-brand underline">
        ← Mine forespørgsler
      </Link>

      <h1 className="mt-3 text-2xl font-bold">Din forespørgsel</h1>
      <p className="mt-1 text-gray-600">
        Skal bruges{" "}
        {new Date(r.needed_date).toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long" })}
      </p>

      <ul className="mt-4 divide-y divide-gray-200 rounded-lg border border-gray-300">
        {varer.map((v) => (
          <li key={v.p!.name} className="flex justify-between p-3 text-sm">
            <span>{v.p!.name}</span>
            <span className="tabular-nums">
              {Number(v.quantity).toLocaleString("da-DK")} {v.p!.unit}
            </span>
          </li>
        ))}
      </ul>

      {fejl && <p className="mt-4 rounded-md bg-red-100 p-3 text-brand-dark">{fejl}</p>}

      {valgt && valgtButik && (
        <div className="mt-6 rounded-lg border border-green-600 bg-green-50 p-4">
          <p className="font-semibold">Du har valgt {valgtButik.name}</p>
          <p className="mt-1 text-sm">
            {kr(Number(valgt.price_total) + (valgt.includes_delivery ? Number(valgt.delivery_fee ?? 0) : 0))} i alt ·{" "}
            {valgt.includes_delivery ? "leveres til dig" : "afhentes i butikken"}
          </p>
          <p className="mt-3 text-sm">
            {valgtButik.address}, {valgtButik.postal_code} {valgtButik.city}
            {valgtButik.phone && (
              <>
                <br />
                Telefon: <a href={`tel:${valgtButik.phone}`} className="underline">{valgtButik.phone}</a>
              </>
            )}
          </p>
          <p className="mt-2 text-sm text-gray-600">Slagteren kan se, at du har valgt deres tilbud. Ring gerne for at aftale tidspunkt.</p>
        </div>
      )}

      {!valgt && (
        <>
          <h2 className="mt-8 text-lg font-semibold">
            Tilbud {tilbud && tilbud.length > 0 ? `(${tilbud.length})` : ""}
          </h2>

          {(!tilbud || tilbud.length === 0) && (
            <p className="mt-2 text-gray-600">
              {kanVaelge
                ? "Ingen tilbud endnu. Slagterne har normalt svaret inden for 24 timer."
                : "Der kom ingen tilbud på denne forespørgsel."}
            </p>
          )}

          <ul className="mt-3 space-y-3">
            {(tilbud ?? []).map((t, i) => {
              const b = (Array.isArray(t.butchers) ? t.butchers[0] : t.butchers) as Butik | null;
              const levering = t.includes_delivery ? Number(t.delivery_fee ?? 0) : 0;
              return (
                <li key={t.id} className={`rounded-lg border p-4 ${i === 0 ? "border-brand" : "border-gray-300"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{b?.name ?? "Slagter"}</p>
                      <p className="text-sm text-gray-600">{b?.city}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold">{kr(Number(t.price_total) + levering)}</p>
                      {i === 0 && tilbud!.length > 1 && <p className="text-xs text-brand">Billigst</p>}
                    </div>
                  </div>
                  <p className="mt-2 text-sm">
                    {t.includes_delivery
                      ? `Leveres til dig${levering ? ` (levering ${kr(levering)})` : " – gratis levering"}`
                      : "Afhentes i butikken"}
                  </p>
                  {t.description && <p className="mt-1 text-sm text-gray-700">“{t.description}”</p>}

                  {kanVaelge && (
                    <form action={vaelgTilbud} className="mt-3">
                      <input type="hidden" name="request_id" value={id} />
                      <input type="hidden" name="offer_id" value={t.id} />
                      <button type="submit" className="w-full rounded-lg bg-brand p-2 font-semibold text-white hover:bg-brand-dark">
                        Vælg dette tilbud
                      </button>
                    </form>
                  )}
                </li>
              );
            })}
          </ul>

          {kanVaelge && (
            <form action={annullerForespoergsel} className="mt-8">
              <input type="hidden" name="request_id" value={id} />
              <button type="submit" className="text-sm text-gray-500 underline">
                Annuller forespørgslen
              </button>
            </form>
          )}
        </>
      )}
    </main>
  );
}
