import { useEffect } from "react";

// Объект, а не строка: повтор того же текста — новое сообщение, таймер начнётся заново
export type NoticeValue = { text: string };

type Props = {
  notice: NoticeValue | null;
  onHide: () => void;
};

// Короткое сообщение внизу экрана, через 5 секунд исчезает
export function Notice({ notice, onHide }: Props) {
  useEffect(() => {
    if (notice === null) return;
    const timer = setTimeout(onHide, 5000);
    return () => clearTimeout(timer);
    // onHide меняется на каждом рендере, таймер из-за этого перезапускать нельзя
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [notice]);

  return (
    // Контейнер есть всегда: скринридер читает только изменения внутри уже существующего
    <div
      role="status"
      className="pointer-events-none fixed inset-x-5 bottom-20 z-20 flex justify-center md:bottom-5"
    >
      {notice !== null && (
        <p className="rounded-control bg-raised text-text px-5 py-3 text-sm ring-1 ring-white/15 ring-inset">
          {notice.text}
        </p>
      )}
    </div>
  );
}
