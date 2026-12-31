import { useState } from "react";
import type { CSSProperties } from "react";

type Size = "profile" | "preview" | "row" | "menu" | "comment";

type Props = {
  user: { id: number; display_name: string; avatar_url: string | null };
  size: Size;
};

// Классы целиком: Tailwind не видит собранные из кусков строки
const sizeClasses: Record<Size, string> = {
  profile: "size-26 text-[50px] lg:size-37 lg:text-[68px]", // 104 → 148
  preview: "size-22 text-[40px]", // превью в форме профиля
  row: "size-12 text-[21px]", // строка списка подписчиков
  menu: "size-11 text-lg", // ссылка на свой профиль в шапке сайта
  comment: "size-9 text-[15px]",
};

// Декоративный: имя всегда написано рядом
export function Avatar({ user, size }: Props) {
  const [failed, setFailed] = useState(false);
  const base = `${sizeClasses[size]} shrink-0 overflow-hidden rounded-full`;

  if (user.avatar_url !== null && !failed) {
    return (
      <img
        src={user.avatar_url}
        alt=""
        onError={() => setFailed(true)}
        className={`${base} bg-raised object-cover`}
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      style={lightLeak(user.id)}
      className={`${base} text-text grid place-items-center font-serif leading-none ring-1 ring-white/8 ring-inset text-shadow-[0_1px_8px_rgb(0_0_0/.45)]`}
    >
      {initials(user.display_name)}
    </span>
  );
}

const TINTS = 6; // пары --color-avatar-N / --color-avatar-N-fg в index.css

// «Засветка плёнки»: цветное пятно, второе пятно другого оттенка напротив, мелкое зерно.
// Всё выводится из id — у человека всегда одна и та же картинка.
function lightLeak(id: number): CSSProperties {
  const h = hash(id);
  const main = (h % TINTS) + 1;
  const second = ((main + ((h >>> 3) % (TINTS - 1))) % TINTS) + 1; // всегда другой оттенок
  const x = 20 + ((h >>> 8) % 60); // центр пятна, % от размера
  const y = 15 + ((h >>> 14) % 50);

  return {
    backgroundImage: [
      "radial-gradient(rgba(255,255,255,.12) .6px, transparent 1px)", // зерно
      `radial-gradient(circle at ${100 - x}% ${100 - y}%, color-mix(in srgb, var(--color-avatar-${second}-fg) 33%, transparent), transparent 55%)`,
      `radial-gradient(circle at ${x}% ${y}%, var(--color-avatar-${main}-fg) 0, var(--color-avatar-${main}) 45%, var(--color-bg) 100%)`,
    ].join(", "),
    backgroundSize: "3px 3px, auto, auto",
  };
}

// Соседние id (4, 5, 6) без перемешивания дали бы почти одинаковые картинки
function hash(id: number): number {
  let h = Math.imul(id ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  return (h ^ (h >>> 16)) >>> 0;
}

// До двух букв: первые буквы первых двух слов. Array.from — эмодзи не режется пополам
function initials(name: string): string {
  const words = name.trim().split(/\s+/).slice(0, 2);
  return words
    .map((word) => Array.from(word)[0] ?? "")
    .join("")
    .toLocaleUpperCase("ru");
}
