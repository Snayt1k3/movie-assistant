import { useEffect, useRef } from "react";
import { Link } from "react-router";
import type { LibraryCounts } from "../../api/library";
import { statusDotClasses } from "../title/labels";
import { isStatusTab, tabCount, tabLabels } from "./tabs";
import type { Tab } from "./tabs";

type Props = {
  items: Tab[]; // какие вкладки и в каком порядке
  current: Tab;
  counts: LibraryCounts | null; // null — ещё не загрузились или недоступны; вкладки работают и без них
  to: (tab: Tab) => string; // адрес вкладки: у библиотеки и профиля свои
};

export function LibraryTabs({ items, current, counts, to }: Props) {
  const navRef = useRef<HTMLElement>(null);

  // На телефоне выбранная вкладка может быть за краем. Счётчики меняют ширину ряда — тогда ещё раз.
  // Не scrollIntoView: в профиле ряд ниже экрана, и вместе с ним уезжала бы вся страница.
  useEffect(() => {
    const nav = navRef.current;
    const active = nav?.querySelector("[aria-current]");
    if (!nav || !active) return;
    const navBox = nav.getBoundingClientRect();
    const box = active.getBoundingClientRect();
    nav.scrollLeft += box.left + box.width / 2 - (navBox.left + navBox.width / 2);
  }, [current, counts]);

  return (
    // На узком экране ряд прокручивается вбок, отрицательные поля дают ему дойти до края
    <nav
      ref={navRef}
      aria-label="Разделы библиотеки"
      className="-mx-5 flex [scrollbar-width:none] gap-2 overflow-x-auto px-5 py-1 sm:mx-0 sm:flex-wrap sm:px-0"
    >
      {items.map((tab) => (
        <Link
          key={tab}
          to={to(tab)}
          aria-current={tab === current ? "page" : undefined}
          className="bg-surface hover:text-text focus-visible:outline-accent aria-[current=page]:bg-accent aria-[current=page]:text-on-accent flex h-11 shrink-0 items-center gap-2 rounded-full px-4 text-sm font-bold ring-1 ring-white/8 transition-shadow ring-inset hover:ring-white/24 focus-visible:outline-2 focus-visible:outline-offset-2 aria-[current=page]:ring-0"
        >
          {/* На янтарной вкладке точка тёмная: жёлтая на жёлтом не видна. Совсем не убираем,
              иначе вкладка сузится и соседние съедут */}
          {isStatusTab(tab) && (
            <span
              className={`size-2 rounded-full ${tab === current ? "bg-on-accent" : statusDotClasses[tab]}`}
              aria-hidden="true"
            />
          )}
          {tabLabels[tab]}
          {counts !== null && (
            <span className="font-medium tabular-nums opacity-70">{tabCount(tab, counts)}</span>
          )}
        </Link>
      ))}
    </nav>
  );
}
