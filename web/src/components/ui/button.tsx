import type { ButtonHTMLAttributes } from "react";

const VARIANT = {
  primary: "rounded-lg bg-gold text-ink hover:brightness-95 focus-visible:outline-ink",
  outline: "rounded border border-gold-line bg-gold/10 hover:bg-gold/25 focus-visible:outline-gold-line",
};

const SIZE = {
  lg: "h-[60px] gap-2 px-4 text-[22px] leading-7",
  md: "h-14 gap-2 px-4 text-base leading-6 tracking-[0.15px]",
};

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { variant?: keyof typeof VARIANT; size?: keyof typeof SIZE };

export function Button({ variant = "primary", size = "md", className = "", type = "button", ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={`flex cursor-pointer items-center justify-center font-bold whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 aria-disabled:cursor-not-allowed aria-disabled:opacity-50 ${VARIANT[variant]} ${SIZE[size]} ${className}`}
      {...rest}
    />
  );
}
