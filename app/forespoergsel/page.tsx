// app/forespoergsel/page.tsx
// OPDATERET: Kræver ikke login. Viser links til kundens tidligere forespørgsler fra samme browser.

import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { opretForespoergsel } from "./actions";
import LeveringFelt from "./LeveringFelt";
import ProduktVaelger from "./ProduktVaelger";
import { hentMineLinks } from "@/lib/mine-links";

const felt = "mt-1 w-full rounded-md border border-gray-300 p-2";

export default async function ForespoergselSide({
  searchParams,
}: {
  searchParams: Promise<{ fejl?: string }>;
}) {
  const { fejl } = await searchParams;

  const supabase = await createClient();

  const tokens = await hentMineLinks();
  const tidligere = (
    await Promise.all(
      tokens.slice(0, 5).map(async (t) => {
        const { data } = await supabase.rpc("get_request_public", { p_token: t });
        return data ? { token: t, title: data.title as string, antal: (data.offers as unknown[]).length } : null;
      })
    )
  ).filter((x): x is { token: string; title: string; antal: number } => x !== null);

  const { data: produkter } = await supabase
    .from("products")
    .select("id, name, category, unit")
    .eq("active", true)
    .order("sort_order");

  const minDato = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-bold">Få tilbud fra lokale slagtere</h1>
      <p className="mt-2 text-gray-600">Vælg hvad du skal bruge, så får du op til 5 tilbud at vælge imellem.</p>

      {tidligere.length > 0 && (
        <div className="mt-4 rounded-lg border border-gray-300 p-3">
          <p className="text-sm font-medium">Dine forespørgsler</p>
          <ul className="mt-1 space-y-1 text-sm">
            {tidligere.map((t) => (
              <li key={t.token}>
                <Link href={`/f/${t.token}`} className="text-brand underline">
                  {t.title}
                </Link>{" "}
                <span className="text-gray-500">({t.antal} tilbud)</span>
              </li>
            ))}
          </ul>
        </div>
      )}

      {fejl && <p className="mt-4 rounded-md bg-red-100 p-3 text-brand-dark">{fejl}</p>}

      <form action={opretForespoergsel} className="mt-6 space-y-6">
        <ProduktVaelger produkter={produkter ?? []} />

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="needed_date" className="block text-sm font-medium">Hvornår?</label>
            <input id="needed_date" name="needed_date" type="date" required min={minDato} className={felt} />
          </div>
          <div>
            <label htmlFor="postal_code" className="block text-sm font-medium">Postnummer</label>
            <input id="postal_code" name="postal_code" required inputMode="numeric" pattern="\d{4}" maxLength={4} className={felt} />
          </div>
        </div>

        <LeveringFelt />

        <div>
          <label htmlFor="description" className="block text-sm font-medium">Bemærkninger (valgfrit)</label>
          <input id="description" name="description" maxLength={200} placeholder="F.eks. pakket i 500 g-poser" className={felt} />
        </div>

        <button type="submit" className="w-full rounded-lg bg-brand p-3 font-semibold text-white hover:bg-brand-dark">
          Send forespørgsel
        </button>
      </form>
    </main>
  );
}
