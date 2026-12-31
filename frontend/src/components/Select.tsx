import type { ReactNode } from "react";

type Props = {
  label: string;
  value: string | number | null;
  onChange: (value: string) => void;
  children: ReactNode;
};

// Список с подписью сверху. value: null — выбран пустой пункт
export function Select({ label, value, onChange, children }: Props) {
  return (
    <label className="text-subtle block min-w-0 text-xs font-semibold md:w-40">
      {label}
      <span className="relative mt-1.5 block">
        {/* text-base на телефоне: при меньшем размере iOS приближает страницу на фокусе */}
        <select
          value={value ?? ""}
          onChange={(e) => onChange(e.currentTarget.value)}
          className="bg-surface text-text focus-visible:outline-accent h-11 w-full cursor-pointer appearance-none truncate rounded-xl pr-9 pl-3.5 text-base font-semibold ring-1 ring-white/8 ring-inset hover:ring-white/24 focus-visible:outline-2 md:text-sm"
        >
          {children}
        </select>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="text-subtle pointer-events-none absolute top-1/2 right-3 size-4 -translate-y-1/2"
          aria-hidden="true"
        >
          <path d="m6 9 6 6 6-6" />
        </svg>
      </span>
    </label>
  );
}
