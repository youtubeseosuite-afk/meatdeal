// app/forespoergsel/ProduktVaelger.tsx
// NY FIL: Kunden vælger produkter og antal kg med plus/minus-knapper.

"use client";

import { useState } from "react";

type Produkt = { id: string; name: string };

const TRIN = 0.5;
const MAKS = 100;

function format(kg: number) {
  return kg.toLocaleString("da-DK", { minimumFractionDigits: kg % 1 ? 1 : 0 });
}

export default function ProduktVaelger({ produkter }: { produkter: Produkt[] }) {
  const [antal, setAntal] = useState<Record<string, number>>({});

  const saet = (id: string, kg: number) =>
    setAntal((a) => ({ ...a, [id]: Math.min(Math.max(Math.round(kg / TRIN) * TRIN, 0), MAKS) }));

  const ialt = Object.values(antal).reduce((s, v) => s + v, 0);

  return (
    <fieldset className="space-y-2">
      <legend className="font-semibold">Hvad skal du bruge?</legend>

      {produkter.map((p) => {
        const kg = antal[p.id] ?? 0;
        return (
          <div
            key={p.id}
            className={`flex items-center justify-between rounded-lg border p-3 ${
              kg > 0 ? "border-brand bg-brand-light" : "border-gray-300"
            }`}
          >
            <span className="font-medium">{p.name}</span>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => saet(p.id, kg - TRIN)}
                disabled={kg === 0}
                aria-label={`Mindre ${p.name}`}
                className="h-9 w-9 rounded-full border border-gray-300 text-lg disabled:opacity-30"
              >
                −
              </button>
              <span className="w-16 text-center tabular-nums">{format(kg)} kg</span>
              <button
                type="button"
                onClick={() => saet(p.id, kg + TRIN)}
                aria-label={`Mere ${p.name}`}
                className="h-9 w-9 rounded-full border border-gray-300 text-lg"
              >
                +
              </button>
              <input type="hidden" name={`kg_${p.id}`} value={kg} />
            </div>
          </div>
        );
      })}

      <p className="text-sm text-gray-600">
        {ialt > 0 ? `I alt ${format(ialt)} kg` : "Vælg mindst ét produkt"}
      </p>
    </fieldset>
  );
}
