// app/auth/actions.ts
// NY FIL: Server actions til login, oprettelse af bruger og log ud.

"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

function sikkerNext(next: FormDataEntryValue | null) {
  const v = typeof next === "string" ? next : "";
  return v.startsWith("/") && !v.startsWith("//") ? v : "/";
}

function tekst(form: FormData, navn: string) {
  const v = form.get(navn);
  return typeof v === "string" ? v.trim() : "";
}

export async function logIn(form: FormData) {
  const next = sikkerNext(form.get("next"));
  const supabase = await createClient();

  const { error } = await supabase.auth.signInWithPassword({
    email: tekst(form, "email"),
    password: tekst(form, "password"),
  });

  if (error) {
    redirect(`/auth/login?fejl=${encodeURIComponent("Forkert e-mail eller adgangskode")}&next=${encodeURIComponent(next)}`);
  }

  redirect(next);
}

export async function opretBruger(form: FormData) {
  const next = sikkerNext(form.get("next"));
  const email = tekst(form, "email");
  const password = tekst(form, "password");
  const fullName = tekst(form, "full_name");

  const tilbage = (besked: string) =>
    redirect(`/auth/opret?fejl=${encodeURIComponent(besked)}&next=${encodeURIComponent(next)}`);

  if (!fullName) tilbage("Skriv dit navn");
  if (password.length < 8) tilbage("Adgangskoden skal være mindst 8 tegn");

  const h = await headers();
  const origin = h.get("origin") ?? `https://${h.get("host")}`;

  const supabase = await createClient();
  const { data, error } = await supabase.auth.signUp({
    email,
    password,
    options: {
      data: { full_name: fullName },
      emailRedirectTo: `${origin}/auth/confirm?next=${encodeURIComponent(next)}`,
    },
  });

  if (error) tilbage("Brugeren kunne ikke oprettes. Måske findes e-mailen allerede.");

  if (data.session) redirect(next);

  redirect(`/auth/login?besked=${encodeURIComponent("Tjek din mail og klik på linket for at bekræfte")}&next=${encodeURIComponent(next)}`);
}

export async function logUd() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/");
}
