// app/forespoergsel/ProduktVaelger.tsx
// OPDATERET: Produkter grupperet i kategorier (fold ud/ind). Antal i kg (trin 0,5) eller stk (trin 1).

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
    <fieldset className="space-y-2">
      <legend className="font-semibold">Hvad skal du bruge?</legend>

      {Object.entries(kategorier).map(([kategori, liste], i) => {
        const antalValgt = liste.filter((p) => (antal[p.id] ?? 0) > 0).length;
        return (
          <details key={kategori} open={i === 0} className="rounded-lg border border-gray-300">
            <summary className="flex cursor-pointer items-center justify-between p-3 font-medium">
              <span>{kategori}</span>
              {antalValgt > 0 && (
                <span className="rounded-full bg-brand px-2 py-0.5 text-xs text-white">{antalValgt} valgt</span>
              )}
            </summary>

            <div className="space-y-1 px-3 pb-3">
              {liste.map((p) => {
                const v = antal[p.id] ?? 0;
                return (
                  <div
                    key={p.id}
                    className={`flex items-center justify-between rounded-md p-2 ${v > 0 ? "bg-brand-light" : ""}`}
                  >
                    <span>{p.name}</span>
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
                      <span className="w-16 text-center text-sm tabular-nums">{format(v, p.unit)}</span>
                      <button
                        type="button"
                        onClick={() => saet(p, v + trin(p.unit))}
                        aria-label={`Mere ${p.name}`}
                        className="h-8 w-8 rounded-full border border-gray-300"
                      >
                        +
                      </button>
                      <input type="hidden" name={`antal_${p.id}`} value={v} />
                    </div>
                  </div>
                );
              })}
            </div>
          </details>
        );
      })}

      <p className="text-sm text-gray-600">
        {valgte.length > 0
          ? `Valgt: ${valgte.map((p) => `${p.name} ${format(antal[p.id], p.unit)}`).join(", ")}`
          : "Vælg mindst ét produkt"}
      </p>
    </fieldset>
  );
}
