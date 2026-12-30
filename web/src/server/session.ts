import { forbidden, redirect } from "next/navigation";
import { cache } from "react";
import { createSupabaseServerClient } from "./supabase";

export type Profile = {
  id: string;
  email: string;
  full_name: string;
  avatar_url: string | null;
  department_id: number | null;
  role: "user" | "admin";
};

export async function requireSession() {
  const supabase = await createSupabaseServerClient();
  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) {
    redirect("/login");
  }
  return supabase;
}

export const getCurrentProfile = cache(async (): Promise<Profile> => {
  const supabase = await requireSession();
  const { data, error } = await supabase.rpc("my_profile").single();
  if (error) {
    throw new Error(`Could not load the signed-in profile: ${error.message}`);
  }
  return data as Profile;
});

export async function requireAdmin(): Promise<Profile> {
  const profile = await getCurrentProfile();
  if (profile.role !== "admin") {
    forbidden();
  }
  return profile;
}
