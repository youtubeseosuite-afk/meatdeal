// app/forespoergsel/page.tsx
// NY FIL: Side hvor kunden opretter en forespørgsel på kød og får tilbud fra slagtere.

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { opretForespoergsel } from "./actions";
import LeveringFelt from "./LeveringFelt";

const typer = [
  { value: "privat_fest", label: "Privat fest", eksempel: "Konfirmation, bryllup, fødselsdag" },
  { value: "erhverv", label: "Erhverv", eksempel: "Firmafest, frokost, julegaver" },
  { value: "fryserkoeb", label: "Til fryseren", eksempel: "Halv gris, kvart ko, kødkasse" },
  { value: "forening", label: "Forening", eksempel: "Klubfest, arrangement, event" },
];

const koedtyper = ["Gris", "Kalv", "Okse", "Lam", "Fjerkræ", "Vildt", "Pålæg og delikatesser"];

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
        <a href="/forespoergsel" className="mt-6 inline-block text-brand underline">
          Opret en ny forespørgsel
        </a>
      </main>
    );
  }

  const minDato = new Date(Date.now() + 2 * 86400000).toISOString().slice(0, 10);

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-bold">Få tilbud fra lokale slagtere</h1>
      <p className="mt-2 text-gray-600">Beskriv hvad du skal bruge, så får du op til 5 tilbud at vælge imellem.</p>

      {fejl && <p className="mt-4 rounded-md bg-red-100 p-3 text-brand-dark">{fejl}</p>}

      <form action={opretForespoergsel} className="mt-6 space-y-6">
        <fieldset className="space-y-2">
          <legend className="font-semibold">Hvad skal det bruges til?</legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {typer.map((t) => (
              <label key={t.value} className="flex cursor-pointer gap-3 rounded-lg border border-gray-300 p-3 has-[:checked]:border-brand has-[:checked]:bg-brand-light">
                <input type="radio" name="request_type" value={t.value} required className="mt-1 accent-brand" />
                <span>
                  <span className="block font-medium">{t.label}</span>
                  <span className="block text-sm text-gray-600">{t.eksempel}</span>
                </span>
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="title" className="block text-sm font-medium">Overskrift</label>
          <input id="title" name="title" required maxLength={100} placeholder="F.eks. Konfirmation – 40 personer" className={felt} />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="persons" className="block text-sm font-medium">Antal personer</label>
            <input id="persons" name="persons" type="number" min={1} className={felt} />
          </div>
          <div>
            <label htmlFor="needed_date" className="block text-sm font-medium">Hvornår?</label>
            <input id="needed_date" name="needed_date" type="date" required min={minDato} className={felt} />
          </div>
        </div>

        <fieldset>
          <legend className="text-sm font-medium">Hvilket kød?</legend>
          <div className="mt-2 flex flex-wrap gap-2">
            {koedtyper.map((k) => (
              <label key={k} className="cursor-pointer rounded-full border border-gray-300 px-3 py-1 text-sm has-[:checked]:border-brand has-[:checked]:bg-brand-light">
                <input type="checkbox" name="meat_types" value={k.toLowerCase()} className="sr-only" />
                {k}
              </label>
            ))}
          </div>
        </fieldset>

        <div>
          <label htmlFor="description" className="block text-sm font-medium">Beskriv hvad du ønsker</label>
          <textarea
            id="description"
            name="description"
            rows={4}
            placeholder="F.eks. helstegt pattegris, to slags salat og flûtes. Gerne glutenfrit til to gæster."
            className={felt}
          />
        </div>

        <div className="grid grid-cols-2 gap-4">
          <div>
            <label htmlFor="budget_min" className="block text-sm font-medium">Budget fra (kr.)</label>
            <input id="budget_min" name="budget_min" type="number" min={0} step={100} className={felt} />
          </div>
          <div>
            <label htmlFor="budget_max" className="block text-sm font-medium">Budget til (kr.)</label>
            <input id="budget_max" name="budget_max" type="number" min={0} step={100} className={felt} />
          </div>
        </div>

        <div>
          <label htmlFor="postal_code" className="block text-sm font-medium">Dit postnummer</label>
          <input id="postal_code" name="postal_code" required inputMode="numeric" pattern="\d{4}" maxLength={4} className={felt} />
        </div>

        <LeveringFelt />

        <button type="submit" className="w-full rounded-lg bg-brand p-3 font-semibold text-white hover:bg-brand-dark">
          Send forespørgsel
        </button>
      </form>
    </main>
  );
}
