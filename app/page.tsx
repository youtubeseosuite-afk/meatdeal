// app/page.tsx
// OPDATERET: Forside for kunder – forklarer MeatDeal, viser produktkategorier og leder til forespørgslen. Ingen links for slagtere.

import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = {
  title: "MeatDeal – få tilbud fra lokale slagtere i Trekantområdet",
  description:
    "Vælg kødet, mængden og datoen. Lokale slagtere sender dig deres pris, og du vælger det bedste tilbud. Gratis og uden binding.",
};

const trin = [
  { nr: "1", titel: "Vælg kød og mængde", tekst: "Hakket, steg, koteletter, kylling – vælg hvad du skal bruge, og hvor mange kg." },
  { nr: "2", titel: "Få op til 5 tilbud", tekst: "Slagtere i nærheden ser din forespørgsel og sender en samlet pris. De har 24 timer til at svare." },
  { nr: "3", titel: "Vælg det bedste", tekst: "Sammenlign pris og levering, vælg ét tilbud, og hent kødet i butikken eller få det bragt ud." },
];

const fordele = [
  { titel: "Fersk kød fra slagteren", tekst: "Kød skåret af folk, der kan deres håndværk – ikke fra en køledisk i et supermarked." },
  { titel: "Sammenlign priser", tekst: "Du ser alle tilbud side om side med levering regnet med, så du ved, hvad du betaler." },
  { titel: "Hent eller få leveret", tekst: "Du bestemmer selv, hvor langt du vil køre – eller om slagteren skal komme til dig." },
  { titel: "Støt de lokale", tekst: "Pengene bliver i området hos de slagtere og delikatesser, der holder byen i gang." },
];

const anledninger = ["Julemiddag", "Konfirmation", "Grillfest", "Fyld fryseren", "Fødselsdag", "Firmafest"];

const byer = ["Kolding", "Vejle", "Fredericia", "Middelfart", "Billund", "Haderslev", "Egtved", "Give"];

const spoergsmaal = [
  { q: "Koster det noget?", a: "Nej. Det er gratis at sende en forespørgsel og få tilbud." },
  { q: "Er jeg forpligtet til at købe?", a: "Nej. Du vælger selv et tilbud – eller lader være, hvis ingen af dem passer dig." },
  { q: "Hvordan betaler jeg?", a: "Du betaler direkte til slagteren, når du henter kødet eller får det leveret." },
  { q: "Hvor hurtigt får jeg svar?", a: "Slagterne har 24 timer til at give tilbud. Mange svarer samme dag." },
  { q: "Hvem er slagterne?", a: "Lokale slagtere og delikatesseforretninger, som MeatDeal har godkendt, før de kan give tilbud." },
  { q: "Hvor dækker I?", a: "Vi starter i Trekantområdet og omegn. Flere områder kommer til." },
];

const reserve: Record<string, string[]> = {
  Hakket: ["Hakket oksekød", "Hakket kalv og flæsk", "Frikadellefars"],
  Pølser: ["Medister", "Julemedister", "Grillpølser"],
  Gris: ["Flæskesteg", "Herregårdskoteletter", "Mørbrad"],
  Okse: ["Entrecote", "Culottesteg", "Oksemørbrad"],
  Kalv: ["Kalvecuvette", "Kalvemørbrad", "Kalveschnitzler"],
  Lam: ["Lammekølle", "Lammekrone", "Lammekoteletter"],
  Fjerkræ: ["Hel kylling", "Hel and", "Kyllingebryst"],
};

async function hentKategorier() {
  try {
    if (!process.env.NEXT_PUBLIC_SUPABASE_URL) throw new Error();
    const supabase = await createClient();
    const { data } = await supabase.from("products").select("name, category").eq("active", true).order("sort_order");
    if (!data || data.length === 0) throw new Error();
    const k: Record<string, string[]> = {};
    for (const p of data) (k[p.category] ??= []).push(p.name);
    return { kategorier: k, antal: data.length };
  } catch {
    return { kategorier: reserve, antal: null };
  }
}

function Knap({ children }: { children: React.ReactNode }) {
  return (
    <Link
      href="/forespoergsel"
      className="inline-block rounded-lg bg-brand px-6 py-3 text-lg font-semibold text-white shadow-sm hover:bg-brand-dark"
    >
      {children}
    </Link>
  );
}

export default async function Forside() {
  const { kategorier, antal } = await hentKategorier();

  return (
    <main>
      {/* Top */}
      <section className="bg-brand-light">
        <div className="mx-auto max-w-4xl px-6 py-16 text-center sm:py-24">
          <p className="text-sm font-semibold uppercase tracking-wide text-brand">Trekantområdet</p>
          <h1 className="mt-3 text-4xl font-bold leading-tight sm:text-5xl">Få tilbud fra lokale slagtere</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg text-gray-700">
            Vælg kødet, sig hvor meget og hvornår. Slagtere i nærheden sender dig deres pris – du vælger det bedste.
          </p>
          <div className="mt-8">
            <Knap>Få tilbud nu</Knap>
          </div>
          <p className="mt-4 text-sm text-gray-600">Gratis · Ingen binding · Tager under et minut</p>
        </div>
      </section>

      {/* Sådan virker det */}
      <section className="mx-auto max-w-4xl px-6 py-16">
        <h2 className="text-center text-2xl font-bold">Sådan virker det</h2>
        <div className="mt-10 grid gap-8 sm:grid-cols-3">
          {trin.map((t) => (
            <div key={t.nr} className="text-center">
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-brand text-xl font-bold text-white">
                {t.nr}
              </div>
              <h3 className="mt-4 font-semibold">{t.titel}</h3>
              <p className="mt-2 text-sm text-gray-600">{t.tekst}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Hvad kan du få */}
      <section className="bg-gray-50">
        <div className="mx-auto max-w-4xl px-6 py-16">
          <h2 className="text-center text-2xl font-bold">Hvad kan du få?</h2>
          <p className="mt-2 text-center text-gray-600">
            {antal ? `${antal} slags fersk kød` : "Fersk kød"} fra slagterdisken – her er et udpluk.
          </p>
          <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {Object.entries(kategorier).map(([kategori, navne]) => (
              <div key={kategori} className="rounded-lg border border-gray-200 bg-white p-4">
                <h3 className="font-semibold">{kategori}</h3>
                <p className="mt-1 text-sm text-gray-600">
                  {navne.slice(0, 3).join(", ")}
                  {navne.length > 3 && ` og ${navne.length - 3} mere`}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Anledninger */}
      <section className="mx-auto max-w-4xl px-6 py-16 text-center">
        <h2 className="text-2xl font-bold">Til hverdag og fest</h2>
        <div className="mt-6 flex flex-wrap justify-center gap-2">
          {anledninger.map((a) => (
            <span key={a} className="rounded-full border border-gray-300 px-4 py-2 text-sm">
              {a}
            </span>
          ))}
        </div>
      </section>

      {/* Fordele */}
      <section className="bg-gray-50">
        <div className="mx-auto grid max-w-4xl gap-6 px-6 py-16 sm:grid-cols-2">
          {fordele.map((f) => (
            <div key={f.titel}>
              <h3 className="font-semibold">{f.titel}</h3>
              <p className="mt-1 text-sm text-gray-600">{f.tekst}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Område */}
      <section className="mx-auto max-w-4xl px-6 py-16 text-center">
        <h2 className="text-2xl font-bold">Hvor dækker vi?</h2>
        <p className="mt-2 text-gray-600">Vi starter i Trekantområdet og omegn.</p>
        <p className="mt-4 text-lg">{byer.join(" · ")}</p>
      </section>

      {/* Spørgsmål */}
      <section className="bg-gray-50">
        <div className="mx-auto max-w-2xl px-6 py-16">
          <h2 className="text-center text-2xl font-bold">Spørgsmål og svar</h2>
          <div className="mt-8 divide-y divide-gray-200 rounded-lg border border-gray-200 bg-white">
            {spoergsmaal.map((s) => (
              <details key={s.q} className="group p-4">
                <summary className="flex cursor-pointer list-none items-center justify-between font-medium">
                  {s.q}
                  <span className="text-gray-400 transition-transform group-open:rotate-180">▾</span>
                </summary>
                <p className="mt-2 text-sm text-gray-600">{s.a}</p>
              </details>
            ))}
          </div>
        </div>
      </section>

      {/* Afslutning */}
      <section className="mx-auto max-w-4xl px-6 py-16 text-center">
        <h2 className="text-2xl font-bold">Klar til at finde din slagter?</h2>
        <p className="mt-2 text-gray-600">Det tager under et minut, og du binder dig ikke til noget.</p>
        <div className="mt-6">
          <Knap>Få tilbud nu</Knap>
        </div>
      </section>

      <footer className="border-t border-gray-200">
        <div className="mx-auto max-w-4xl px-6 py-8 text-center text-sm text-gray-500">© MeatDeal.dk</div>
      </footer>
    </main>
  );
}
