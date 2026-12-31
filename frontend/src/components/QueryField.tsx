import { useEffect, useState } from "react";
import { SEARCH_MAX, SEARCH_MIN } from "../api/titles";

type Props = {
  label: string;
  q: string; // "" — запроса нет
  onSearch: (q: string) => void;
  autoFocus?: boolean;
};

// Поле поиска для страниц, где запрос живёт в адресе.
// Набранное уходит в адрес после паузы, чтобы не искать на каждую букву
export function QueryField({ label, q, onSearch, autoFocus = false }: Props) {
  const [text, setText] = useState(q);
  const [sent, setSent] = useState(q); // что отправили отсюда
  const [shown, setShown] = useState(q);

  // Запрос сменили снаружи: сброс, поиск в шапке, «назад». Своё же изменение текст не трогает,
  // иначе стёрлись бы пробел или буквы, набранные за это время
  if (q !== shown) {
    setShown(q);
    if (q !== sent) {
      setSent(q);
      setText(q);
    }
  }

  const trimmed = text.trim();
  const next = trimmed.length >= SEARCH_MIN ? trimmed : "";
  useEffect(() => {
    if (next === q) return;
    const timer = setTimeout(() => {
      setSent(next);
      onSearch(next);
    }, 300);
    return () => clearTimeout(timer);
  }, [next, q, onSearch]);

  return (
    <input
      type="search"
      aria-label={label}
      placeholder={label}
      autoComplete="off"
      autoFocus={autoFocus}
      maxLength={SEARCH_MAX}
      value={text}
      onChange={(e) => setText(e.currentTarget.value)}
      className="rounded-control bg-surface text-text placeholder:text-subtle focus:ring-accent h-12 w-full min-w-0 px-4 text-base ring-1 ring-white/15 outline-hidden ring-inset focus:ring-2"
    />
  );
}
