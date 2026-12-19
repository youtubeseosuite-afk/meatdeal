// app/bliv-slagter/actions.ts
// NY FIL: Opretter slagterbruger + butik (status afventer) fra tilmeldingssiden.

"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function tekst(form: FormData, navn: string) {
  const v = form.get(navn);
  return typeof v === "string" ? v.trim() : "";
}

export async function tilmeldSlagter(form: FormData) {
  const kode = tekst(form, "kode");
  const base = `/bliv-slagter?kode=${encodeURIComponent(kode)}`;
  const fejl = (besked: string): never => redirect(`${base}&fejl=${encodeURIComponent(besked)}`);

  const krav = process.env.SLAGTER_INVITE_KODE;
  if (krav && kode !== krav) fejl("Linket er ikke gyldigt. Kontakt MeatDeal.");

  const navn = tekst(form, "full_name");
  const email = tekst(form, "email");
  const password = tekst(form, "password");
  const phone = tekst(form, "phone");
  const butik = tekst(form, "butik_navn");
  const adresse = tekst(form, "adresse");
  const postnr = tekst(form, "postnr");
  const cvr = tekst(form, "cvr");
  const levering = form.get("levering") === "on";
  const afhentning = form.get("afhentning") === "on";
  const radius = Number(tekst(form, "radius") || 0);
  const leveringspris = tekst(form, "leveringspris");

  if (!navn || !butik || !adresse || !phone) fejl("Udfyld alle felter med *");
  if (password.length < 8) fejl("Adgangskoden skal være mindst 8 tegn");
  if (!/^\d{4}$/.test(postnr)) fejl("Skriv et gyldigt postnummer");
  if (cvr && !/^\d{8}$/.test(cvr)) fejl("CVR-nummeret skal være 8 cifre");
  if (!levering && !afhentning) fejl("Vælg afhentning, levering eller begge");
  if (levering && (!Number.isFinite(radius) || radius < 1)) fejl("Skriv hvor langt du leverer (km)");

  const supabase = await createClient();

  const { data: post } = await supabase.from("postnumre").select("postnr").eq("postnr", postnr).maybeSingle();
  if (!post) fejl("Vi dækker ikke det postnummer endnu – vi starter i Trekantområdet");

  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;

  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      emailRedirectTo: `${origin}/auth/confirm?next=/slagter`,
      data: {
        full_name: navn,
        phone,
        butik: {
          navn: butik,
          adresse,
          postnr,
          cvr,
          afhentning,
          levering,
          radius: levering ? Math.round(radius) : 0,
          leveringspris: levering ? leveringspris : "",
          beskrivelse: tekst(form, "beskrivelse"),
        },
      },
    },
  });

  if (error) fejl("Tilmeldingen kunne ikke gennemføres. Måske findes e-mailen allerede.");

  if (data.session) redirect("/slagter");
  redirect(`${base}&sendt=1`);
}
