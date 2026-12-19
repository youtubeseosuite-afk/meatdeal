// app/forespoergsel/page.tsx
// OPDATERET: Kvitteringen linker til "Mine forespørgsler", hvor tilbuddene kommer.

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { opretForespoergsel } from "./actions";
import LeveringFelt from "./LeveringFelt";
import ProduktVaelger from "./ProduktVaelger";

const felt = "mt-1 w-full rounded-md border border-gray-300 p-2";

export default async function ForespoergselSide({
  searchParams,
}: {
  searchParams: Promise<{ fejl?: string; sendt?: string }>;
}) {
  const { fejl, sendt } = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login?next=/forespoergsel");

  if (sendt !== undefined) {
    const antal = Number(sendt);
    return (
      <main className="mx-auto max-w-xl p-6">
        <h1 className="text-2xl font-bold">Din forespørgsel er sendt</h1>
        {antal > 0 ? (
          <p className="mt-3">
            Den er sendt til <strong>{antal}</strong> {antal === 1 ? "slagter" : "slagtere"}. Du får besked,
            når tilbuddene kommer – normalt inden for 24 timer.
          </p>
        ) : (
          <p className="mt-3">
            Vi fandt desværre ingen slagtere inden for din afstand. Prøv at øge radius eller vælge levering.
          </p>
        )}
        <div className="mt-6 flex gap-4">
          <a href="/mine" className="rounded-lg bg-brand px-4 py-2 font-semibold text-white">
            Se mine forespørgsler
          </a>
          <a href="/forespoergsel" className="py-2 text-brand underline">
            Opret en ny
          </a>
        </div>
      </main>
    );
  }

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
