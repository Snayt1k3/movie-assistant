import { useLayoutEffect, useRef } from "react";
import type { ReactNode } from "react";

type Size = "sm" | "md" | "lg";

type Props = {
  labelledBy: string; // id заголовка внутри окна
  size: Size; // sm — окно записи библиотеки, md — списки людей, lg — форма профиля
  onClose: () => void;
  children: ReactNode;
};

const sizeClasses: Record<Size, string> = {
  sm: "m-auto w-[calc(100%-2.5rem)] max-w-105",
  // md и lg на телефоне — во весь экран: форма длинная, в маленьком окне её неудобно листать
  md: "m-0 size-full max-h-none max-w-none sm:m-auto sm:h-auto sm:max-h-[calc(100dvh-4rem)] sm:w-[calc(100%-2.5rem)] sm:max-w-140 sm:rounded-card",
  lg: "m-0 size-full max-h-none max-w-none sm:m-auto sm:h-auto sm:max-h-[calc(100dvh-4rem)] sm:w-[calc(100%-2.5rem)] sm:max-w-170 sm:rounded-card",
};

// Модальное окно. Рендерить, только когда оно открыто: закрывает его родитель, убирая компонент.
export function Dialog({ labelledBy, size, onClose, children }: Props) {
  const dialogRef = useRef<HTMLDialogElement>(null);

  // showModal, а не атрибут open: так браузер сам держит фокус внутри и закрывает по Esc.
  // Layout-эффект закрывает окно до удаления из DOM, иначе фокус не вернётся на кнопку.
  useLayoutEffect(() => {
    const dialog = dialogRef.current;
    dialog?.showModal();
    return () => dialog?.close();
  }, []);

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby={labelledBy}
      onCancel={(e) => {
        e.preventDefault(); // закрывает React, убирая компонент
        onClose();
      }}
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose(); // клик по фону вокруг окна
      }}
      className={`${sizeClasses[size]} bg-surface text-muted ring-1 ring-white/10 ring-inset backdrop:bg-black/70 ${size === "sm" ? "rounded-card" : ""}`}
    >
      {children}
    </dialog>
  );
}
