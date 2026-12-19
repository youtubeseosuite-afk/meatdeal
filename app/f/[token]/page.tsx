// app/f/[token]/page.tsx
// NY FIL: Kundens hemmelige side for én forespørgsel – virker uden login. Viser varer og tilbud; login først ved valg.

import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { headers } from "next/headers";
import { createClient } from "@/lib/supabase/server";
import { vaelgViaLink } from "./actions";

export const metadata: Metadata = { title: "Din forespørgsel – MeatDeal", robots: { index: false, follow: false } };

type Tilbud = {
  id: string;
  price_total: number;
  description: string;
  includes_delivery: boolean;
  delivery_fee: number | null;
  status: string;
  butik: string;
  by: string;
  adresse: string | null;
  telefon: string | null;
};

type Forespoergsel = {
  id: string;
  title: string;
  description: string | null;
  needed_date: string;
  status: string;
  offer_deadline: string;
  chosen_offer_id: string | null;
  claimed: boolean;
  modtagere: number;
  items: { name: string; unit: string; quantity: number }[];
  offers: Tilbud[];
};

const UUID = /^[0-9a-f-]{36}$/i;

function kr(n: number) {
  return `${n.toLocaleString("da-DK")} kr.`;
}

function samlet(t: Tilbud) {
  return Number(t.price_total) + (t.includes_delivery ? Number(t.delivery_fee ?? 0) : 0);
}

export default async function LinkSide({
  params,
  searchParams,
}: {
  params: Promise<{ token: string }>;
  searchParams: Promise<{ ny?: string; vaelg?: string; fejl?: string }>;
}) {
  const { token } = await params;
  const { ny, vaelg, fejl } = await searchParams;
  if (!UUID.test(token)) notFound();

  const supabase = await createClient();
  const { data } = await supabase.rpc("get_request_public", { p_token: token });
  if (!data) notFound();
  const r = data as Forespoergsel;

  const h = await headers();
  const link = `https://${h.get("host")}/f/${token}`;

  const kanVaelge = r.status === "aaben" || r.status === "fuld";
  const valgt = r.offers.find((o) => o.id === r.chosen_offer_id);
  const bekraeft = vaelg ? r.offers.find((o) => o.id === vaelg) : undefined;

  return (
    <main className="mx-auto max-w-xl p-6">
      {ny && (
        <div className="mb-6 rounded-lg border border-green-600 bg-green-50 p-4">
          <p className="font-semibold">Din forespørgsel er sendt</p>
          <p className="mt-1 text-sm">
            {r.modtagere > 0
              ? `Den er sendt til ${r.modtagere} ${r.modtagere === 1 ? "slagter" : "slagtere"}. Tilbuddene dukker op her inden for 24 timer.`
              : "Vi fandt desværre ingen slagtere inden for din afstand. Prøv at øge radius eller vælge levering."}
          </p>
          <p className="mt-3 text-sm font-medium">Gem dette link, så du kan finde dine tilbud igen:</p>
          <input readOnly value={link} className="mt-1 w-full rounded-md border border-gray-300 bg-white p-2 text-sm" />
          <p className="mt-1 text-xs text-gray-600">Du kan også finde det under "Få tilbud" i denne browser.</p>
        </div>
      )}

      <h1 className="text-2xl font-bold">Din forespørgsel</h1>
      <p className="mt-1 text-gray-600">
        Skal bruges{" "}
        {new Date(r.needed_date).toLocaleDateString("da-DK", { weekday: "long", day: "numeric", month: "long" })}
      </p>

      <ul className="mt-4 divide-y divide-gray-200 rounded-lg border border-gray-300">
        {r.items.map((v) => (
          <li key={v.name} className="flex justify-between p-3 text-sm">
            <span>{v.name}</span>
            <span className="tabular-nums">
              {Number(v.quantity).toLocaleString("da-DK")} {v.unit}
            </span>
          </li>
        ))}
      </ul>

      {fejl && <p className="mt-4 rounded-md bg-red-100 p-3 text-brand-dark">{fejl}</p>}

      {bekraeft && kanVaelge && (
        <form action={vaelgViaLink} className="mt-6 rounded-lg border border-brand bg-brand-light p-4">
          <input type="hidden" name="token" value={token} />
          <input type="hidden" name="offer_id" value={bekraeft.id} />
          <p className="font-semibold">Bekræft dit valg</p>
          <p className="mt-1 text-sm">
            {bekraeft.butik}, {bekraeft.by} – {kr(samlet(bekraeft))}
          </p>
          <button type="submit" className="mt-3 w-full rounded-lg bg-brand p-2 font-semibold text-white">
            Ja, vælg dette tilbud
          </button>
        </form>
      )}

      {valgt ? (
        <div className="mt-6 rounded-lg border border-green-600 bg-green-50 p-4">
          <p className="font-semibold">Du har valgt {valgt.butik}</p>
          <p className="mt-1 text-sm">
            {kr(samlet(valgt))} i alt · {valgt.includes_delivery ? "leveres til dig" : "afhentes i butikken"}
          </p>
          {valgt.adresse && <p className="mt-2 text-sm">{valgt.adresse}</p>}
          {valgt.telefon && (
            <p className="text-sm">
              Telefon: <a href={`tel:${valgt.telefon}`} className="underline">{valgt.telefon}</a>
            </p>
          )}
        </div>
      ) : (
        <>
          <h2 className="mt-8 text-lg font-semibold">Tilbud {r.offers.length > 0 && `(${r.offers.length})`}</h2>

          {r.offers.length === 0 && (
            <p className="mt-2 text-gray-600">
              {kanVaelge ? "Ingen tilbud endnu. Kig forbi igen senere." : "Der kom ingen tilbud på denne forespørgsel."}
            </p>
          )}

          <ul className="mt-3 space-y-3">
            {r.offers.map((t, i) => {
              const levering = t.includes_delivery ? Number(t.delivery_fee ?? 0) : 0;
              return (
                <li key={t.id} className={`rounded-lg border p-4 ${i === 0 ? "border-brand" : "border-gray-300"}`}>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="font-semibold">{t.butik}</p>
                      <p className="text-sm text-gray-600">{t.by}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-lg font-bold">{kr(samlet(t))}</p>
                      {i === 0 && r.offers.length > 1 && <p className="text-xs text-brand">Billigst</p>}
                    </div>
                  </div>
                  <p className="mt-2 text-sm">
                    {t.includes_delivery
                      ? `Leveres til dig${levering ? ` (levering ${kr(levering)})` : " – gratis levering"}`
                      : "Afhentes i butikken"}
                  </p>
                  {t.description && <p className="mt-1 text-sm text-gray-700">“{t.description}”</p>}

                  {kanVaelge && (
                    <form action={vaelgViaLink} className="mt-3">
                      <input type="hidden" name="token" value={token} />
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

          {kanVaelge && r.offers.length > 0 && !r.claimed && (
            <p className="mt-4 text-sm text-gray-600">
              Når du vælger et tilbud, opretter du en gratis bruger, så slagteren ved, hvem kødet er til.{" "}
              <Link href={`/auth/login?next=${encodeURIComponent(`/f/${token}`)}`} className="text-brand underline">
                Har du allerede en bruger?
              </Link>
            </p>
          )}
        </>
      )}
    </main>
  );
}
