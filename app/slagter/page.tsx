// app/slagter/page.tsx
// OPDATERET: Viser besked, mens butikken afventer godkendelse.

import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const statusTekst: Record<string, string> = {
  aaben: "Åben",
  fuld: "Fuld",
  valgt: "Afsluttet",
  annulleret: "Annulleret",
  udloebet: "Udløbet",
};

const matchTekst: Record<string, string> = {
  levering: "Levering",
  afhentning: "Afhentning",
  begge: "Levering eller afhentning",
};

function dato(d: string) {
  return new Date(d).toLocaleDateString("da-DK", { day: "numeric", month: "short" });
}

export default async function SlagterSide() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login?next=/slagter");

  const { data: butikker } = await supabase.from("butchers").select("id, name, status").eq("owner_id", user.id);

  if (!butikker || butikker.length === 0) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <h1 className="text-2xl font-bold">Forespørgsler</h1>
        <p className="mt-3 text-gray-600">Din bruger er ikke tilknyttet en butik endnu.</p>
      </main>
    );
  }

  if (butikker.every((b) => b.status === "afventer")) {
    return (
      <main className="mx-auto max-w-2xl p-6">
        <h1 className="text-2xl font-bold">Tak – din butik afventer godkendelse</h1>
        <p className="mt-3 text-gray-600">
          Vi kigger på din tilmelding og godkender den hurtigst muligt. Derefter begynder du at modtage forespørgsler.
        </p>
      </main>
    );
  }

  const ids = butikker.filter((b) => b.status === "godkendt" || b.status === "pauset").map((b) => b.id);

  const [{ data: modtaget }, { data: tilbud }] = await Promise.all([
    supabase
      .from("request_recipients")
      .select(
        "request_id, butcher_id, match_type, distance_km, viewed_at, created_at, requests(title, needed_date, city, postal_code, status, offer_deadline)"
      )
      .in("butcher_id", ids)
      .order("created_at", { ascending: false }),
    supabase.from("offers").select("request_id, status, price_total").in("butcher_id", ids),
  ]);

  const mineTilbud = new Map((tilbud ?? []).map((t) => [t.request_id, t]));

  return (
    <main className="mx-auto max-w-2xl p-6">
      <h1 className="text-2xl font-bold">Forespørgsler</h1>
      <p className="mt-1 text-sm text-gray-600">{butikker.map((b) => b.name).join(", ")}</p>

      {(!modtaget || modtaget.length === 0) && (
        <p className="mt-6 text-gray-600">Ingen forespørgsler endnu. Du får besked, når der kommer nogen.</p>
      )}

      <ul className="mt-6 space-y-3">
        {(modtaget ?? []).map((m) => {
          const r = Array.isArray(m.requests) ? m.requests[0] : m.requests;
          if (!r) return null;
          const mitTilbud = mineTilbud.get(m.request_id);
          const ny = !m.viewed_at;

          return (
            <li key={m.request_id}>
              <Link
                href={`/slagter/${m.request_id}`}
                className={`block rounded-lg border p-4 hover:border-brand ${ny ? "border-brand" : "border-gray-300"}`}
              >
                <div className="flex items-start justify-between gap-3">
                  <p className="font-medium">{r.title}</p>
                  {ny && <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white">Ny</span>}
                </div>
                <p className="mt-1 text-sm text-gray-600">
                  {dato(r.needed_date)} · {r.postal_code} {r.city} · {Number(m.distance_km).toLocaleString("da-DK")} km ·{" "}
                  {matchTekst[m.match_type] ?? m.match_type}
                </p>
                <p className="mt-2 text-sm">
                  {mitTilbud ? (
                    <span className="text-green-700">
                      Tilbud sendt: {Number(mitTilbud.price_total).toLocaleString("da-DK")} kr.
                      {mitTilbud.status === "valgt" && " – valgt af kunden"}
                      {mitTilbud.status === "afvist" && " – ikke valgt"}
                    </span>
                  ) : (
                    <span className="text-gray-700">{statusTekst[r.status] ?? r.status} – intet tilbud endnu</span>
                  )}
                </p>
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
