import { notFound, redirect } from "next/navigation";
import type { NextRequest } from "next/server";
import { devLogin } from "@/lib/dev-login";
import { createSupabaseServerClient } from "@/server/supabase";

export async function GET(request: NextRequest) {
  const credentials = devLogin(process.env, request.nextUrl.searchParams.get("as"));
  if (!credentials) {
    notFound();
  }
  const supabase = await createSupabaseServerClient();
  const { error } = await supabase.auth.signInWithPassword(credentials);
  if (error) {
    redirect("/login?error=dev");
  }
  await supabase.rpc("touch_last_login");
  redirect("/");
}
