// app/mine/actions.ts
// NY FIL: Kunden vælger et tilbud eller annullerer sin forespørgsel.

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function tekst(form: FormData, navn: string) {
  const v = form.get(navn);
  return typeof v === "string" ? v.trim() : "";
}

export async function vaelgTilbud(form: FormData) {
  const requestId = tekst(form, "request_id");
  const offerId = tekst(form, "offer_id");

  const supabase = await createClient();
  const { error } = await supabase.rpc("choose_offer", { p_offer_id: offerId });

  if (error) {
    redirect(`/mine/${requestId}?fejl=${encodeURIComponent("Tilbuddet kunne ikke vælges. Prøv igen.")}`);
  }

  redirect(`/mine/${requestId}`);
}

export async function annullerForespoergsel(form: FormData) {
  const requestId = tekst(form, "request_id");

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/auth/login");

  await supabase
    .from("requests")
    .update({ status: "annulleret" })
    .eq("id", requestId)
    .eq("customer_id", user.id)
    .in("status", ["aaben", "fuld"]);

  redirect("/mine");
}
