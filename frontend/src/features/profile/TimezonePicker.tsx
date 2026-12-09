import { useId, useMemo, useRef, useState } from "react";
import type { KeyboardEvent } from "react";
import { allZones, findZone, searchZones } from "./timezones";

type Props = {
  value: string; // IANA-пояс
  onChange: (value: string) => void;
};

const MAX_SHOWN = 60; // больше в списке никто листать не будет — уточнят запрос

// Поле с поиском (ARIA combobox): в покое показывает выбранный пояс, при наборе — совпадения.
// Стрелки двигают подсветку, Enter выбирает, Esc закрывает список, не закрывая окно.
export function TimezonePicker({ value, onChange }: Props) {
  const id = useId();
  const listId = `${id}-list`;
  const zones = useMemo(() => allZones(value), [value]);
  const selected = findZone(zones, value);
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);
  const listRef = useRef<HTMLUListElement>(null);

  const results = useMemo(() => searchZones(zones, query).slice(0, MAX_SHOWN), [zones, query]);

  function openList() {
    setOpen(true);
    setQuery("");
    setActive(
      Math.max(
        0,
        zones.findIndex((zone) => zone.id === value),
      ),
    );
  }

  function choose(zoneId: string) {
    onChange(zoneId);
    setOpen(false);
  }

  function moveTo(index: number) {
    setActive(index);
    // Подсвеченный вариант должен быть виден в прокручиваемом списке
    listRef.current?.children[index]?.scrollIntoView({ block: "nearest" });
  }

  function handleKeyDown(e: KeyboardEvent<HTMLInputElement>) {
    if (!open) {
      if (e.key === "ArrowDown" || e.key === "Enter") {
        e.preventDefault();
        openList();
      }
      return;
    }
    switch (e.key) {
      case "ArrowDown":
        e.preventDefault();
        moveTo(Math.min(active + 1, results.length - 1));
        return;
      case "ArrowUp":
        e.preventDefault();
        moveTo(Math.max(active - 1, 0));
        return;
      case "Enter": {
        e.preventDefault(); // не отправлять форму
        const zone = results[active];
        if (zone !== undefined) choose(zone.id);
        return;
      }
      case "Escape":
        e.preventDefault(); // иначе Esc закроет всё окно редактирования
        setOpen(false);
        return;
    }
  }

  return (
    <div className="relative">
      <label htmlFor={id} className="text-muted block text-sm font-medium">
        Часовой пояс
      </label>
      <div className="relative mt-2">
        <input
          id={id}
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={
            open && results[active] !== undefined ? `${id}-${active}` : undefined
          }
          autoComplete="off"
          value={open ? query : (selected?.city ?? value)}
          placeholder={open ? "Город, страна или UTC+3" : undefined}
          onFocus={openList}
          onClick={() => {
            if (!open) openList();
          }}
          onBlur={() => setOpen(false)}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
            setActive(0);
          }}
          onKeyDown={handleKeyDown}
          className="rounded-control bg-raised text-text ring-faint focus:ring-accent placeholder:text-faint block h-13 w-full pr-20 pl-4 text-base ring-1 outline-hidden transition-shadow ring-inset focus:ring-2"
        />
        {!open && selected !== undefined && (
          <span className="text-subtle pointer-events-none absolute inset-y-0 right-4 flex items-center text-sm tabular-nums">
            {selected.offset}
          </span>
        )}
      </div>

      {open && (
        <ul
          ref={listRef}
          id={listId}
          role="listbox"
          aria-label="Часовые пояса"
          className="rounded-control bg-raised absolute inset-x-0 top-full z-10 mt-2 max-h-64 overflow-y-auto p-1.5 shadow-2xl ring-1 shadow-black ring-white/10 ring-inset"
        >
          {results.length === 0 && <li className="px-3 py-3 text-sm">Ничего не нашлось</li>}
          {results.map((zone, i) => (
            <li
              key={zone.id}
              id={`${id}-${i}`}
              role="option"
              aria-selected={zone.id === value}
              // mousedown, а не click: иначе поле потеряет фокус и список закроется раньше клика
              onMouseDown={(e) => {
                e.preventDefault();
                choose(zone.id);
              }}
              onMouseMove={() => setActive(i)}
              className={`flex cursor-pointer items-center gap-3 rounded-lg px-3 py-2 ${i === active ? "bg-white/8" : ""}`}
            >
              <span className="min-w-0 flex-1">
                <span className="text-text block truncate text-[15px]">
                  {zone.city}
                  {zone.id === value && <span className="text-accent"> ✓</span>}
                </span>
                <span className="block truncate text-xs">{zone.name}</span>
              </span>
              <span className="text-subtle shrink-0 text-sm tabular-nums">{zone.offset}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
