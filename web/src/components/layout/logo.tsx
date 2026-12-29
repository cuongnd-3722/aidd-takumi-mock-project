import Image from "next/image";

export function Logo({ alt, width, height }: { alt: string; width: number; height: number }) {
  return (
    <Image
      src="/assets/shared/logo.png"
      alt={alt}
      width={width}
      height={height}
      style={{ width, height }}
      className="object-contain"
    />
  );
}
