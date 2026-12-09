import type { ComponentProps } from "react";

type Variant = "primary" | "ghost";

// Все обычные атрибуты <button> (type, disabled, onClick…) проходят через ...rest.
type Props = Omit<ComponentProps<"button">, "className"> & {
  variant?: Variant; // primary — янтарная, ghost — тёмная с обводкой
  fullWidth?: boolean; // false — по содержимому
  square?: boolean; // квадрат 52×52 под одну иконку
};

const base =
  "rounded-control focus-visible:outline-accent inline-flex h-13 cursor-pointer items-center justify-center gap-2.5 text-[15px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-3 disabled:pointer-events-none disabled:opacity-60";

const variants: Record<Variant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  ghost: "bg-sunken text-text ring-1 ring-white/14 ring-inset hover:ring-white/28",
};

export function Button({ variant = "primary", fullWidth = true, square = false, ...rest }: Props) {
  const width = square ? "size-13 shrink-0" : fullWidth ? "w-full px-6" : "shrink-0 px-6";
  return <button {...rest} className={`${base} ${variants[variant]} ${width}`} />;
}
