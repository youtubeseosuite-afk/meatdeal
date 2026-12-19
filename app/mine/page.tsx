// app/mine/page.tsx
// NY FIL: Kundens oversigt over egne forespørgsler og antal tilbud.

import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const statusTekst: Record<string, string> = {
  aaben: "Venter på tilbud",
  fuld: "Alle tilbud modtaget",
  valgt: "Tilbud valgt",
  annulleret: "Annulleret",
  udloebet: "Udløbet",
};

export default async function MineSide() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login?next=/mine");

  const { data: forespoergsler } = await supabase
    .from("requests")
    .select("id, title, needed_date, status, created_at, offers(id, status)")
    .eq("customer_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <main className="mx-auto max-w-2xl p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl font-bold">Mine forespørgsler</h1>
        <Link href="/forespoergsel" className="rounded-lg bg-brand px-3 py-2 text-sm font-semibold text-white">
          Ny forespørgsel
        </Link>
      </div>

      {(!forespoergsler || forespoergsler.length === 0) && (
        <p className="mt-6 text-gray-600">Du har ingen forespørgsler endnu.</p>
      )}

      <ul className="mt-6 space-y-3">
        {(forespoergsler ?? []).map((f) => {
          const tilbud = (f.offers ?? []).filter((o: { status: string }) => o.status !== "trukket_tilbage");
          return (
            <li key={f.id}>
              <Link href={`/mine/${f.id}`} className="block rounded-lg border border-gray-300 p-4 hover:border-brand">
                <p className="font-medium">{f.title}</p>
                <p className="mt-1 text-sm text-gray-600">
                  {new Date(f.needed_date).toLocaleDateString("da-DK", { day: "numeric", month: "long" })} ·{" "}
                  {statusTekst[f.status] ?? f.status}
                </p>
                {tilbud.length > 0 && f.status !== "valgt" && (
                  <p className="mt-2 text-sm font-medium text-brand">
                    {tilbud.length} {tilbud.length === 1 ? "tilbud" : "tilbud"} – se og vælg
                  </p>
                )}
              </Link>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
