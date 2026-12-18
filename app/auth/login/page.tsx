// app/auth/login/page.tsx
// NY FIL: Login-side.

import Link from "next/link";
import { logIn } from "../actions";

const felt = "mt-1 w-full rounded-md border border-gray-300 p-2";

export default async function LoginSide({
  searchParams,
}: {
  searchParams: Promise<{ fejl?: string; besked?: string; next?: string }>;
}) {
  const { fejl, besked, next = "/" } = await searchParams;

  return (
    <main className="mx-auto max-w-sm p-6">
      <h1 className="text-2xl font-bold">Log ind</h1>

      {besked && <p className="mt-4 rounded-md bg-green-100 p-3 text-green-800">{besked}</p>}
      {fejl && <p className="mt-4 rounded-md bg-red-100 p-3 text-red-800">{fejl}</p>}

      <form action={logIn} className="mt-6 space-y-4">
        <input type="hidden" name="next" value={next} />
        <div>
          <label htmlFor="email" className="block text-sm font-medium">E-mail</label>
          <input id="email" name="email" type="email" required autoComplete="email" className={felt} />
        </div>
        <div>
          <label htmlFor="password" className="block text-sm font-medium">Adgangskode</label>
          <input id="password" name="password" type="password" required autoComplete="current-password" className={felt} />
        </div>
        <button type="submit" className="w-full rounded-lg bg-brand p-3 font-semibold text-white hover:bg-brand-dark">
          Log ind
        </button>
      </form>

      <p className="mt-6 text-sm">
        Ny her?{" "}
        <Link href={`/auth/opret?next=${encodeURIComponent(next)}`} className="text-brand underline">
          Opret en bruger
        </Link>
      </p>
    </main>
  );
}
