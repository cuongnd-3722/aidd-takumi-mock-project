import { notFound } from "next/navigation";
import { requireAdmin } from "@/server/session";

export default async function DevAdminOnlyPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }
  await requireAdmin();
  return <main id="main" className="page-gutter pt-32 pb-24 text-2xl font-bold text-gold">Admins only</main>;
}
