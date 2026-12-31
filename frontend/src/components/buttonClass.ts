export type ButtonVariant = "primary" | "ghost"; // янтарная или тёмная с обводкой

const base =
  "rounded-control focus-visible:outline-accent inline-flex h-13 cursor-pointer items-center justify-center gap-2.5 text-[15px] font-bold transition focus-visible:outline-2 focus-visible:outline-offset-3 disabled:pointer-events-none disabled:opacity-60";

const variants: Record<ButtonVariant, string> = {
  primary: "bg-accent text-on-accent hover:bg-accent-hover",
  ghost: "bg-sunken text-text ring-1 ring-white/14 ring-inset hover:ring-white/28",
};

// Вид кнопки без ширины: общий для <button> и ссылки
export function buttonClass(variant: ButtonVariant): string {
  return `${base} ${variants[variant]}`;
}
