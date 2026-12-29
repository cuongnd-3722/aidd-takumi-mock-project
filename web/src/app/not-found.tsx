import { getTranslations } from "next-intl/server";
import { SystemPage } from "@/components/ui/system-page";

export default async function NotFound() {
  const t = await getTranslations("common.system");
  return <SystemPage title={t("notFoundTitle")} image="/assets/system/not-found.webp" body={t("body")} />;
}
