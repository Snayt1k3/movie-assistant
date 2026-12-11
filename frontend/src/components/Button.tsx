import type { ComponentProps } from "react";
import { buttonClass } from "./buttonClass";
import type { ButtonVariant } from "./buttonClass";

// Все обычные атрибуты <button> (type, disabled, onClick…) проходят через ...rest.
type Props = Omit<ComponentProps<"button">, "className"> & {
  variant?: ButtonVariant;
  fullWidth?: boolean; // false — по содержимому
  square?: boolean; // квадрат 52×52 под одну иконку
};

export function Button({ variant = "primary", fullWidth = true, square = false, ...rest }: Props) {
  const width = square ? "size-13 shrink-0" : fullWidth ? "w-full px-6" : "shrink-0 px-6";
  return <button {...rest} className={`${buttonClass(variant)} ${width}`} />;
}
