// app/bliv-slagter/page.tsx
// NY FIL: Skjult tilmeldingsside for slagtere. Deles som link: /bliv-slagter?kode=DIN_KODE. Ikke linket fra forsiden og ikke indekseret.

import type { Metadata } from "next";
import { tilmeldSlagter } from "./actions";

export const metadata: Metadata = {
  title: "Bliv slagter på MeatDeal",
  robots: { index: false, follow: false },
};

const felt = "mt-1 w-full rounded-md border border-gray-300 p-2";

export default async function BlivSlagterSide({
  searchParams,
}: {
  searchParams: Promise<{ kode?: string; fejl?: string; sendt?: string }>;
}) {
  const { kode = "", fejl, sendt } = await searchParams;

  const krav = process.env.SLAGTER_INVITE_KODE;
  if (krav && kode !== krav) {
    return (
      <main className="mx-auto max-w-md p-6">
        <h1 className="text-2xl font-bold">Linket er ikke gyldigt</h1>
        <p className="mt-3 text-gray-600">Kontakt MeatDeal for at få et nyt link.</p>
      </main>
    );
  }

  if (sendt) {
    return (
      <main className="mx-auto max-w-md p-6">
        <h1 className="text-2xl font-bold">Tak for din tilmelding</h1>
        <p className="mt-3">
          Tjek din mail og klik på linket for at bekræfte din e-mail. Derefter godkender vi din butik – du hører fra os
          inden for et par dage.
        </p>
      </main>
    );
  }

  return (
    <main className="mx-auto max-w-xl p-6">
      <h1 className="text-2xl font-bold">Bliv slagter på MeatDeal</h1>
      <p className="mt-2 text-gray-600">
        Få forespørgsler fra kunder i dit område og giv tilbud, når det passer dig. Gratis de første 6 måneder.
      </p>

      {fejl && <p className="mt-4 rounded-md bg-red-100 p-3 text-brand-dark">{fejl}</p>}

      <form action={tilmeldSlagter} className="mt-6 space-y-6">
        <input type="hidden" name="kode" value={kode} />

        <fieldset className="space-y-4">
          <legend className="font-semibold">Butikken</legend>
          <div>
            <label htmlFor="butik_navn" className="block text-sm font-medium">Butikkens navn *</label>
            <input id="butik_navn" name="butik_navn" required className={felt} />
          </div>
          <div>
            <label htmlFor="adresse" className="block text-sm font-medium">Adresse *</label>
            <input id="adresse" name="adresse" required placeholder="Vejnavn og nummer" className={felt} />
          </div>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="postnr" className="block text-sm font-medium">Postnummer *</label>
              <input id="postnr" name="postnr" required inputMode="numeric" pattern="\d{4}" maxLength={4} className={felt} />
            </div>
            <div>
              <label htmlFor="cvr" className="block text-sm font-medium">CVR-nummer</label>
              <input id="cvr" name="cvr" inputMode="numeric" pattern="\d{8}" maxLength={8} className={felt} />
            </div>
          </div>
          <div>
            <label htmlFor="beskrivelse" className="block text-sm font-medium">Kort om butikken</label>
            <input id="beskrivelse" name="beskrivelse" maxLength={200} placeholder="F.eks. eget slagteri, dansk friland" className={felt} />
          </div>
        </fieldset>

        <fieldset className="space-y-3">
          <legend className="font-semibold">Afhentning og levering *</legend>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="afhentning" defaultChecked className="accent-brand" />
            Kunder kan hente i butikken
          </label>
          <label className="flex items-center gap-2">
            <input type="checkbox" name="levering" className="accent-brand" />
            Vi leverer
          </label>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="radius" className="block text-sm font-medium">Leverer op til (km)</label>
              <input id="radius" name="radius" type="number" min={1} max={200} className={felt} />
            </div>
            <div>
              <label htmlFor="leveringspris" className="block text-sm font-medium">Leveringspris (kr.)</label>
              <input id="leveringspris" name="leveringspris" type="number" min={0} className={felt} />
            </div>
          </div>
        </fieldset>

        <fieldset className="space-y-4">
          <legend className="font-semibold">Dit login</legend>
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label htmlFor="full_name" className="block text-sm font-medium">Dit navn *</label>
              <input id="full_name" name="full_name" required autoComplete="name" className={felt} />
            </div>
            <div>
              <label htmlFor="phone" className="block text-sm font-medium">Telefon *</label>
              <input id="phone" name="phone" type="tel" required autoComplete="tel" className={felt} />
            </div>
          </div>
          <div>
            <label htmlFor="email" className="block text-sm font-medium">E-mail *</label>
            <input id="email" name="email" type="email" required autoComplete="email" className={felt} />
          </div>
          <div>
            <label htmlFor="password" className="block text-sm font-medium">Adgangskode * (mindst 8 tegn)</label>
            <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={felt} />
          </div>
        </fieldset>

        <button type="submit" className="w-full rounded-lg bg-brand p-3 font-semibold text-white hover:bg-brand-dark">
          Tilmeld butik
        </button>
      </form>
    </main>
  );
}
