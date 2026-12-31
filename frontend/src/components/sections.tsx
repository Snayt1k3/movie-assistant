import type { ReactNode } from "react";

type Section = { to: string; label: string; icon: ReactNode };

// Разделы сайта для шапки и нижней панели. icon — содержимое <svg viewBox="0 0 24 24">
export const sections: Section[] = [
  {
    to: "/",
    label: "Главная",
    icon: <path d="M4 10.5 12 4l8 6.5V19a1 1 0 0 1-1 1h-4.5v-5.5h-5V20H5a1 1 0 0 1-1-1z" />,
  },
  {
    to: "/catalog",
    label: "Каталог",
    icon: (
      <>
        <circle cx="12" cy="12" r="8.5" />
        <path d="m15.5 8.5-2 5-5 2 2-5z" />
      </>
    ),
  },
  {
    to: "/feed",
    label: "Лента",
    icon: <path d="M4 6h16M4 12h16M4 18h10" />,
  },
  {
    to: "/library",
    label: "Библиотека",
    icon: (
      <>
        <rect x="3.5" y="4" width="7" height="16" rx="1.5" />
        <rect x="13.5" y="4" width="7" height="16" rx="1.5" />
      </>
    ),
  },
];
