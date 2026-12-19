// app/f/[token]/actions.ts
// NY FIL: Kunden vælger et tilbud via sit hemmelige link. Kræver login – derefter knyttes forespørgslen til kontoen.

"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function tekst(form: FormData, navn: string) {
  const v = form.get(navn);
  return typeof v === "string" ? v.trim() : "";
}

export async function vaelgViaLink(form: FormData) {
  const token = tekst(form, "token");
  const offerId = tekst(form, "offer_id");
  const her = `/f/${token}`;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    const next = `${her}?vaelg=${offerId}`;
    redirect(
      `/auth/opret?next=${encodeURIComponent(next)}&besked=${encodeURIComponent("Opret en bruger for at vælge tilbuddet")}`
    );
  }

  const { data: requestId, error: claimError } = await supabase.rpc("claim_request", { p_token: token });
  if (claimError || !requestId) {
    redirect(`${her}?fejl=${encodeURIComponent("Forespørgslen er knyttet til en anden bruger.")}`);
  }

  const { error } = await supabase.rpc("choose_offer", { p_offer_id: offerId });
  if (error) {
    redirect(`${her}?fejl=${encodeURIComponent("Tilbuddet kunne ikke vælges. Prøv igen.")}`);
  }

  redirect(`/mine/${requestId}`);
}
