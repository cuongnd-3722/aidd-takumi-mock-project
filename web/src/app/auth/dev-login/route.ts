import { notFound, redirect } from "next/navigation";
import { devLogin } from "@/lib/dev-login";
import { createSupabaseServerClient } from "@/server/supabase";

export async function GET() {
  const credentials = devLogin(process.env);
  if (!credentials) {
    notFound();
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(credentials);
  redirect(error ? "/login?error=dev" : "/");
}
