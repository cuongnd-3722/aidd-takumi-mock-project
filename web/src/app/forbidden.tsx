import { getTranslations } from "next-intl/server";
import { SystemPage } from "@/components/ui/system-page";

export default async function Forbidden() {
  const t = await getTranslations("common.system");
  return <SystemPage title={t("forbiddenTitle")} image="/assets/system/access-denied.webp" body={t("body")} />;
}
