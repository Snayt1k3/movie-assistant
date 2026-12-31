import type { ReactNode } from "react";

type Props = { tone?: "error" | "info"; children: ReactNode };

// Сообщение под полями формы
export function AuthMessage({ tone = "error", children }: Props) {
  return tone === "error" ? (
    <p role="alert" className="text-danger text-sm">
      {children}
    </p>
  ) : (
    <p role="status" className="text-[15px] leading-relaxed">
      {children}
    </p>
  );
}
