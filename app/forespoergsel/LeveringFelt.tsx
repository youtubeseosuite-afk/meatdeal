// app/forespoergsel/LeveringFelt.tsx
// NY FIL: Klientkomponent til valg af levering/afhentning og radius med skyder.

"use client";

import { useState } from "react";

const valg = [
  { value: "levering", label: "Levering", hjaelp: "Slagteren kører ud til dig" },
  { value: "afhentning", label: "Afhentning", hjaelp: "Du henter selv i butikken" },
  { value: "begge", label: "Begge dele", hjaelp: "Få tilbud på begge" },
] as const;

export default function LeveringFelt() {
  const [fulfilment, setFulfilment] = useState<string>("begge");
  const [radius, setRadius] = useState(25);

  const visRadius = fulfilment === "afhentning" || fulfilment === "begge";
  const visAdresse = fulfilment === "levering" || fulfilment === "begge";

  return (
    <fieldset className="space-y-4">
      <legend className="font-semibold">Hvordan vil du have kødet?</legend>

      <div className="grid gap-2 sm:grid-cols-3">
        {valg.map((v) => (
          <label
            key={v.value}
            className={`cursor-pointer rounded-lg border p-3 ${
              fulfilment === v.value ? "border-brand bg-brand-light" : "border-gray-300"
            }`}
          >
            <input
              type="radio"
              name="fulfilment"
              value={v.value}
              checked={fulfilment === v.value}
              onChange={() => setFulfilment(v.value)}
              className="sr-only"
            />
            <span className="block font-medium">{v.label}</span>
            <span className="block text-sm text-gray-600">{v.hjaelp}</span>
          </label>
        ))}
      </div>

      {visRadius && (
        <div>
          <label htmlFor="pickup_radius_km" className="block text-sm font-medium">
            Hvor langt vil du køre for at hente? <strong>{radius} km</strong>
          </label>
          <input
            id="pickup_radius_km"
            name="pickup_radius_km"
            type="range"
            min={5}
            max={100}
            step={5}
            value={radius}
            onChange={(e) => setRadius(Number(e.target.value))}
            className="mt-2 w-full accent-brand"
          />
          <div className="flex justify-between text-xs text-gray-500">
            <span>5 km</span>
            <span>100 km</span>
          </div>
        </div>
      )}

      {!visRadius && <input type="hidden" name="pickup_radius_km" value={25} />}

      {visAdresse && (
        <div>
          <label htmlFor="address" className="block text-sm font-medium">
            Leveringsadresse
          </label>
          <input
            id="address"
            name="address"
            required={fulfilment === "levering"}
            placeholder="Vejnavn og nummer"
            className="mt-1 w-full rounded-md border border-gray-300 p-2"
          />
        </div>
      )}
    </fieldset>
  );
}
