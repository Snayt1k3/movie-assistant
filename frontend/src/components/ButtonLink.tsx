import { Link } from "react-router";
import type { ComponentProps } from "react";
import { buttonClass } from "./buttonClass";
import type { ButtonVariant } from "./buttonClass";

type Props = Omit<ComponentProps<typeof Link>, "className"> & { variant?: ButtonVariant };

// Ссылка, которая выглядит как Button
export function ButtonLink({ variant = "primary", ...rest }: Props) {
  return <Link {...rest} className={`${buttonClass(variant)} shrink-0 px-6`} />;
}
