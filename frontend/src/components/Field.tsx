import { useId } from "react";
import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"input">, "className"> & {
  label: string;
  hint?: string; // подсказка под полем; ошибка её заменяет
  error?: string;
};

export function Field({ label, hint, error, ...rest }: Props) {
  const noteId = useId();
  const note = error ?? hint;
  const invalid = error !== undefined;

  return (
    <div>
      <label className="text-muted block text-sm font-medium">
        {label}
        {/* text-base (16px): при меньшем размере iOS приближает страницу на фокусе */}
        <input
          {...rest}
          aria-invalid={invalid}
          aria-describedby={note !== undefined ? noteId : undefined}
          className="rounded-control bg-raised text-text ring-faint focus:ring-accent aria-invalid:ring-danger mt-2 block h-13 w-full px-4 text-base ring-1 outline-hidden transition-shadow ring-inset focus:ring-2"
        />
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
