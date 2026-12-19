// app/forespoergsel/ProduktVaelger.tsx
// OPDATERET: Viser kun kategorierne. Klik åbner én kategori ad gangen som dropdown. Valgte produkter vises som chips øverst.

"use client";

import { useState } from "react";

type Produkt = { id: string; name: string; category: string; unit: string };

const MAKS = 100;

function trin(unit: string) {
  return unit === "stk" ? 1 : 0.5;
}

function format(antal: number, unit: string) {
  const tal = antal.toLocaleString("da-DK", { minimumFractionDigits: antal % 1 ? 1 : 0 });
  return `${tal} ${unit}`;
}

export default function ProduktVaelger({ produkter }: { produkter: Produkt[] }) {
  const [antal, setAntal] = useState<Record<string, number>>({});
  const [aaben, setAaben] = useState<string | null>(null);

  const saet = (p: Produkt, vaerdi: number) => {
    const t = trin(p.unit);
    setAntal((a) => ({ ...a, [p.id]: Math.min(Math.max(Math.round(vaerdi / t) * t, 0), MAKS) }));
  };

  const kategorier = produkter.reduce<Record<string, Produkt[]>>((acc, p) => {
    (acc[p.category] ??= []).push(p);
    return acc;
  }, {});

  const valgte = produkter.filter((p) => (antal[p.id] ?? 0) > 0);

  return (
    <fieldset className="space-y-3">
      <legend className="font-semibold">Hvad skal du bruge?</legend>

      {valgte.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {valgte.map((p) => (
            <button
              key={p.id}
              type="button"
              onClick={() => saet(p, 0)}
              className="rounded-full bg-brand px-3 py-1 text-sm text-white"
              aria-label={`Fjern ${p.name}`}
            >
              {p.name} {format(antal[p.id], p.unit)} ✕
            </button>
          ))}
        </div>
      )}

      <div className="divide-y divide-gray-200 rounded-lg border border-gray-300">
        {Object.entries(kategorier).map(([kategori, liste]) => {
          const erAaben = aaben === kategori;
          const antalValgt = liste.filter((p) => (antal[p.id] ?? 0) > 0).length;

          return (
            <div key={kategori}>
              <button
                type="button"
                onClick={() => setAaben(erAaben ? null : kategori)}
                aria-expanded={erAaben}
                className="flex w-full items-center justify-between p-3 text-left font-medium"
              >
                <span>{kategori}</span>
                <span className="flex items-center gap-2">
                  {antalValgt > 0 && (
                    <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white">{antalValgt}</span>
                  )}
                  <span className={`text-gray-500 transition-transform ${erAaben ? "rotate-180" : ""}`}>▾</span>
                </span>
              </button>

              {erAaben && (
                <div className="max-h-72 space-y-1 overflow-y-auto px-3 pb-3">
                  {liste.map((p) => {
                    const v = antal[p.id] ?? 0;
                    return (
                      <div
                        key={p.id}
                        className={`flex items-center justify-between rounded-md p-2 ${v > 0 ? "bg-brand-light" : ""}`}
                      >
                        <span className="text-sm">{p.name}</span>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => saet(p, v - trin(p.unit))}
                            disabled={v === 0}
                            aria-label={`Mindre ${p.name}`}
                            className="h-8 w-8 rounded-full border border-gray-300 disabled:opacity-30"
                          >
                            −
                          </button>
                          <span className="w-14 text-center text-sm tabular-nums">{format(v, p.unit)}</span>
                          <button
                            type="button"
                            onClick={() => saet(p, v + trin(p.unit))}
                            aria-label={`Mere ${p.name}`}
                            className="h-8 w-8 rounded-full border border-gray-300"
                          >
                            +
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {produkter.map((p) => (
        <input key={p.id} type="hidden" name={`antal_${p.id}`} value={antal[p.id] ?? 0} />
      ))}

      {valgte.length === 0 && <p className="text-sm text-gray-600">Vælg mindst ét produkt</p>}
    </fieldset>
  );
}
