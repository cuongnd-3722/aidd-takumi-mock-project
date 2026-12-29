type IconProps = { src: string; className?: string };

export function Icon({ src, className = "" }: IconProps) {
  const mask = `url(${src}) center / contain no-repeat`;
  return (
    <span
      aria-hidden="true"
      className={`inline-block size-6 shrink-0 bg-current ${className}`}
      style={{ mask, WebkitMask: mask }}
    />
  );
}
