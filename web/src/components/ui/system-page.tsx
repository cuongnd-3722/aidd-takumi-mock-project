import Image from "next/image";

export function SystemPage({ title, image, body }: { title: string; image: string; body: string }) {
  return (
    <main id="main" className="relative flex min-h-screen flex-1 flex-col items-center overflow-hidden bg-[#01121c] px-6 pt-16 pb-16 text-center sm:pt-32">
      <Image src="/assets/system/background.webp" alt="" fill priority sizes="100vw" className="object-cover" />
      <h1 className="relative text-[40px] leading-[48px] font-bold tracking-[-0.25px] sm:text-[57px] sm:leading-[64px]">{title}</h1>
      <Image src={image} alt="" width={702} height={545} priority className="relative h-auto w-full max-w-[702px]" />
      <p className="relative text-lg sm:whitespace-pre-line leading-7 font-bold sm:text-2xl sm:leading-8">{body}</p>
    </main>
  );
}
