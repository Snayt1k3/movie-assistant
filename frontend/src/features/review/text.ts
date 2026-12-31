import type { Visibility } from "../../api/types";

// Лид — первый абзац, если он короткий и за ним есть продолжение. Отдельного поля
// у рецензии нет: в макете это крупная первая фраза, остальное — обычный текст.
const LEAD_MAX = 200;

export type ReviewText = { lead: string | null; rest: string };

export function splitReview(body: string): ReviewText {
  const [first = "", ...others] = body.split(/\n\s*\n/);
  const rest = others.join("\n\n").trim();
  if (rest === "" || first.length > LEAD_MAX) return { lead: null, rest: body };
  return { lead: first.trim(), rest };
}

// «3 октября 2026»
export function reviewDate(iso: string): string {
  return new Intl.DateTimeFormat("ru", { day: "numeric", month: "long", year: "numeric" })
    .format(new Date(iso))
    .replace(/\s*г\.$/, "");
}

export const visibilityLabels: Record<Visibility, string> = {
  public: "Все",
  followers: "Подписчики",
  private: "Только я",
};

// Подпись на своей карточке, когда рецензию видят не все
export const visibilityNotes: Record<Visibility, string | null> = {
  public: null,
  followers: "Видят подписчики",
  private: "Видите только вы",
};
