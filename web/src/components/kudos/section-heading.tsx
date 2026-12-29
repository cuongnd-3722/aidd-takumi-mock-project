export function SectionHeading({
  id,
  eyebrow,
  title,
  children,
}: {
  id: string;
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <div className="flex flex-col gap-4">
      <p className="text-2xl leading-8 font-bold">{eyebrow}</p>
      <div className="h-px bg-line" />
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h2
          id={id}
          className="text-[40px] leading-[48px] font-bold tracking-[-0.25px] text-gold sm:text-[57px] sm:leading-[64px]"
        >
          {title}
        </h2>
        {children}
      </div>
    </div>
  );
}
