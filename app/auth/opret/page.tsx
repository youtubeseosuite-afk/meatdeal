// app/auth/opret/page.tsx
// OPDATERET: Kan vise en besked (f.eks. når kunden skal oprette sig for at vælge et tilbud).

import Link from "next/link";
import { opretBruger } from "../actions";

const felt = "mt-1 w-full rounded-md border border-gray-300 p-2";

export default async function OpretSide({
  searchParams,
}: {
  searchParams: Promise<{ fejl?: string; besked?: string; next?: string }>;
}) {
  const { fejl, besked, next = "/" } = await searchParams;

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="text-2xl font-bold">Opret bruger</h1>

      {besked && <p className="mt-4 rounded-md bg-green-100 p-3 text-green-800">{besked}</p>}
      {fejl && <p className="mt-4 rounded-md bg-red-100 p-3 text-red-800">{fejl}</p>}

      <form action={opretBruger} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={next} />
        <div>
          <label htmlFor="full_name" className="block text-sm font-medium">Navn</label>
          <input id="full_name" name="full_name" required autoComplete="name" className={felt} />
        </div>
        <div>
          <label htmlFor="email" className="block text-sm font-medium">E-mail</label>
          <input id="email" name="email" type="email" required autoComplete="email" className={felt} />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium">Adgangskode (mindst 8 tegn)</label>
          <input id="password" name="password" type="password" required minLength={8} autoComplete="new-password" className={felt} />
        </div>
        <button type="submit" className="w-full rounded-lg bg-brand p-3 font-semibold text-white hover:bg-brand-dark">
          Opret bruger
        </button>
      </form>

      <p className="mt-6 text-sm">
        Har du allerede en bruger?{" "}
        <Link href={`/auth/login?next=${encodeURIComponent(next)}`} className="text-brand underline">
          Log ind
        </Link>
      </p>
    </main>
  );
}
