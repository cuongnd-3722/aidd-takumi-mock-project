import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "./supabase";

export async function requireSession() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    redirect("/login");
  }
  return supabase;
}
