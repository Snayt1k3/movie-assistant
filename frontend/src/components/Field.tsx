import { useId } from "react";
import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"input">, "className" | "prefix"> & {
  label: string;
  hint?: string; // подсказка под полем; ошибка её заменяет
  error?: string;
  prefix?: string; // неизменяемый знак перед текстом, например «@»
  counter?: string; // справа от подписи, например «14 / 64»
};

export function Field({ label, hint, error, prefix, counter, ...rest }: Props) {
  const noteId = useId();
  const note = error ?? hint;
  const invalid = error !== undefined;

  return (
    <div>
      <label className="text-muted block text-sm font-medium">
        <span className="flex justify-between gap-3">
          {label}
          {counter !== undefined && <span className="text-faint tabular-nums">{counter}</span>}
        </span>
        <span className="relative mt-2 block">
          {prefix !== undefined && (
            <span
              aria-hidden="true"
              className="text-faint pointer-events-none absolute inset-y-0 left-4 flex items-center text-base font-semibold"
            >
              {prefix}
            </span>
          )}
          {/* text-base (16px): при меньшем размере iOS приближает страницу на фокусе */}
          <input
            {...rest}
            aria-invalid={invalid}
            aria-describedby={note !== undefined ? noteId : undefined}
            className={`rounded-control bg-raised text-text ring-faint focus:ring-accent aria-invalid:ring-danger block h-13 w-full pr-4 text-base ring-1 outline-hidden transition-shadow ring-inset focus:ring-2 ${prefix !== undefined ? "pl-8.5" : "pl-4"}`}
          />
        </span>
      </label>
      {note !== undefined && (
        <p
          id={noteId}
          className={invalid ? "text-danger mt-2 text-sm" : "text-subtle mt-2 text-sm"}
        >
          {note}
        </p>
      )}
    </div>
  );
}
