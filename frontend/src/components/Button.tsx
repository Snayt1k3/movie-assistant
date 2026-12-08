import type { ComponentProps } from "react";

// Все обычные атрибуты <button> (type, disabled, onClick…) проходят через ...rest.
type Props = Omit<ComponentProps<"button">, "className">;

export function Button(props: Props) {
  return (
    <button
      {...props}
      className="rounded-control bg-accent text-on-accent hover:bg-accent-hover focus-visible:outline-accent h-13 w-full cursor-pointer px-6 text-[15px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-3 disabled:pointer-events-none disabled:opacity-60"
    />
  );
}
