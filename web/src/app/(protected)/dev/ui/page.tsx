import { notFound } from "next/navigation";
import { UiSamples } from "./ui-samples";

export default function DevUiPage() {
  if (process.env.NODE_ENV !== "development") {
    notFound();
  }
  return (
    <main id="main" className="page-gutter flex flex-col gap-6 pt-32 pb-24">
      <h1 className="text-2xl font-bold text-gold">UI samples (development only)</h1>
      <UiSamples />
    </main>
  );
}
