"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/server/supabase";

export async function loginWithGoogle(): Promise<void> {
  const origin = (await headers()).get("origin");
  if (!origin?.startsWith("http")) {
    redirect("/login?error=oauth");
  }
  const supabase = await createSupabaseServerClient();
  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: { redirectTo: `${origin}/auth/callback` },
  });
  redirect(error || !data.url ? "/login?error=oauth" : data.url);
}

export async function logout(): Promise<void> {
  const supabase = await createSupabaseServerClient();
  await supabase.auth.signOut({ scope: "local" });
  redirect("/login");
}
