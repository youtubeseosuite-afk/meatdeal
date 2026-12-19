// components/Topbar.tsx
// NY FIL: Topbar med logo, links og røde tællere for nye tilbud/forespørgsler. Vises på alle sider.

import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { logUd } from "@/app/auth/actions";

type Ulaest = {
  role: "customer" | "butcher" | "admin" | null;
  nye_tilbud: number;
  nye_forespoergsler: number;
  svar_paa_tilbud: number;
};

function Taeller({ n }: { n: number }) {
  if (!n) return null;
  return (
    <span className="ml-1 inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand px-1.5 text-xs font-semibold text-white">
      {n}
    </span>
  );
}

export default async function Topbar() {
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL) return null;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let u: Ulaest | null = null;
  if (user) {
    const { data } = await supabase.rpc("my_unread");
    u = data as Ulaest | null;
  }

  const erSlagter = u?.role === "butcher";

  return (
    <header className="border-b border-gray-200">
      <nav className="mx-auto flex max-w-2xl items-center justify-between p-4">
        <Link href={erSlagter ? "/slagter" : "/"} className="text-lg font-bold text-brand">
          MeatDeal
        </Link>

        <div className="flex items-center gap-4 text-sm">
          {!user && (
            <Link href="/auth/login" className="underline">
              Log ind
            </Link>
          )}

          {user && erSlagter && (
            <Link href="/slagter" className="flex items-center">
              Forespørgsler
              <Taeller n={(u?.nye_forespoergsler ?? 0) + (u?.svar_paa_tilbud ?? 0)} />
            </Link>
          )}

          {user && !erSlagter && (
            <Link href="/mine" className="flex items-center">
              Mine forespørgsler
              <Taeller n={u?.nye_tilbud ?? 0} />
            </Link>
          )}

          {user && (
            <form action={logUd}>
              <button type="submit" className="text-gray-500 underline">
                Log ud
              </button>
            </form>
          )}
        </div>
      </nav>
    </header>
  );
}
