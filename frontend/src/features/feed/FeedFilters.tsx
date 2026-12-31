import { audiences, kinds } from "./filters";
import type { Filters } from "./filters";

type Props = { filters: Filters; onChange: (filters: Filters) => void };

export function FeedFilters({ filters, onChange }: Props) {
  return (
    <div className="flex flex-col gap-4">
      <div
        role="group"
        aria-label="Чьи события"
        className="bg-surface flex gap-1 rounded-xl p-1 ring-1 ring-white/8 ring-inset sm:self-start"
      >
        {audiences.map(({ value, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={value === filters.following}
            onClick={() => onChange({ ...filters, following: value })}
            className="text-subtle hover:text-text aria-pressed:bg-line aria-pressed:text-text focus-visible:outline-accent h-10 flex-1 cursor-pointer rounded-[9px] px-2 text-[13px] font-semibold transition-colors focus-visible:outline-2 aria-pressed:font-bold sm:w-32 sm:flex-none"
          >
            {label}
          </button>
        ))}
      </div>
      {/* На телефоне — одной строкой, которая прокручивается до края экрана */}
      <div
        role="group"
        aria-label="Какие события"
        className="-mx-5 flex [scrollbar-width:none] gap-2 overflow-x-auto px-5 py-0.5 sm:mx-0 sm:flex-wrap sm:px-0"
      >
        {kinds.map(({ value, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={value === filters.kind}
            onClick={() => onChange({ ...filters, kind: value })}
            className="bg-surface hover:text-text focus-visible:outline-accent aria-pressed:bg-accent aria-pressed:text-on-accent h-10 shrink-0 cursor-pointer rounded-full px-3.5 text-[13px] font-semibold ring-1 ring-white/8 transition-shadow ring-inset hover:ring-white/24 focus-visible:outline-2 focus-visible:outline-offset-2 aria-pressed:ring-0 md:h-9"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
