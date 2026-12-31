import { audiences, kinds } from "./filters";
import type { Filters } from "./filters";

type Props = { filters: Filters; onChange: (filters: Filters) => void };

// На телефоне — одна строка, которая прокручивается до края экрана; на широком — столбец
export function FeedFilters({ filters, onChange }: Props) {
  return (
    <div className="-mx-5 flex [scrollbar-width:none] items-center gap-2 overflow-x-auto px-5 py-0.5 sm:mx-0 sm:px-0.5 lg:flex-col lg:items-stretch lg:gap-5 lg:overflow-visible lg:px-0">
      <div
        role="group"
        aria-label="Чьи события"
        className="bg-surface flex shrink-0 gap-1 rounded-xl p-1 ring-1 ring-white/8 ring-inset"
      >
        {audiences.map(({ value, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={value === filters.following}
            onClick={() => onChange({ ...filters, following: value })}
            className="text-subtle hover:text-text aria-pressed:bg-line aria-pressed:text-text focus-visible:outline-accent h-10 flex-1 cursor-pointer rounded-[9px] px-3.5 text-[13px] font-semibold transition-colors focus-visible:outline-2 aria-pressed:font-bold"
          >
            {label}
          </button>
        ))}
      </div>
      <div role="group" aria-label="Какие события" className="flex shrink-0 lg:flex-col">
        {kinds.map(({ value, label }) => (
          <button
            key={label}
            type="button"
            aria-pressed={value === filters.kind}
            onClick={() => onChange({ ...filters, kind: value })}
            className="text-subtle hover:text-text aria-pressed:text-accent focus-visible:outline-accent h-11 shrink-0 cursor-pointer rounded-lg px-3 text-left text-sm font-semibold transition-colors focus-visible:outline-2 focus-visible:-outline-offset-2 aria-pressed:font-bold lg:h-10"
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}
