import { plural } from "./format";

// Даты здесь — строки «2026-12-11» без времени и пояса: сервер знает только день выхода серии.
// Такие строки сравниваются обычными < и >.

// Сегодня в поясе пользователя
export function todayIn(timeZone: string): string {
  return dayIn(new Date(), timeZone);
}

// День, на который момент времени приходится в поясе пользователя
export function dayIn(date: Date, timeZone: string): string {
  // en-CA пишет дату как 2026-12-11
  return inZone("en-CA", { year: "numeric", month: "2-digit", day: "2-digit" }, timeZone, date);
}

// «18:40»
export function clockTime(iso: string, timeZone: string): string {
  return inZone("ru", { hour: "2-digit", minute: "2-digit" }, timeZone, new Date(iso));
}

export function greeting(timeZone: string): string {
  const hour = Number(inZone("en-GB", { hour: "2-digit", hourCycle: "h23" }, timeZone));
  if (hour >= 5 && hour < 12) return "Доброе утро";
  if (hour >= 12 && hour < 18) return "Добрый день";
  if (hour >= 18 && hour < 23) return "Добрый вечер";
  return "Доброй ночи";
}

function inZone(
  locale: string,
  options: Intl.DateTimeFormatOptions,
  timeZone: string,
  date = new Date(),
): string {
  try {
    return new Intl.DateTimeFormat(locale, { ...options, timeZone }).format(date);
  } catch {
    return new Intl.DateTimeFormat(locale, options).format(date); // браузер не знает этот пояс
  }
}

export function addDays(day: string, n: number): string {
  const date = toDate(day);
  date.setUTCDate(date.getUTCDate() + n);
  return date.toISOString().slice(0, 10);
}

// Понедельник той же недели
export function weekStart(day: string): string {
  const fromMonday = (toDate(day).getUTCDay() + 6) % 7; // getUTCDay: воскресенье — 0
  return addDays(day, -fromMonday);
}

export function weekDays(start: string): string[] {
  return Array.from({ length: 7 }, (_, i) => addDays(start, i));
}

// «Среда, 9 декабря»
export function longDate(day: string): string {
  const text = formatDay(day, { weekday: "long", day: "numeric", month: "long" });
  return text.charAt(0).toLocaleUpperCase("ru") + text.slice(1);
}

// «Сегодня», «Вчера», «Среда, 9 декабря»
export function dayHeading(day: string, today: string): string {
  if (day === today) return "Сегодня";
  if (day === addDays(today, -1)) return "Вчера";
  return longDate(day);
}

// «Ср»
export function weekdayShort(day: string): string {
  return formatDay(day, { weekday: "short" });
}

// «янв», «май»
export function monthShort(day: string): string {
  return formatDay(day, { month: "short" }).slice(0, 3);
}

// «Декабрь 2026»
export function monthAndYear(day: string): string {
  const month = formatDay(day, { month: "long" });
  return `${month.charAt(0).toLocaleUpperCase("ru")}${month.slice(1)} ${day.slice(0, 4)}`;
}

export function dayNumber(day: string): number {
  return toDate(day).getUTCDate();
}

// «7 – 13 декабря», «28 декабря – 3 января»
export function weekRange(start: string): string {
  const end = addDays(start, 6);
  const sameMonth = start.slice(0, 7) === end.slice(0, 7);
  const from = sameMonth
    ? String(dayNumber(start))
    : formatDay(start, { day: "numeric", month: "long" });
  return `${from} – ${formatDay(end, { day: "numeric", month: "long" })}`;
}

// «сегодня», «вчера», «3 дня назад»
export function daysAgo(day: string, today: string): string {
  const days = Math.round((toDate(today).getTime() - toDate(day).getTime()) / 86_400_000);
  if (days <= 0) return "сегодня";
  if (days === 1) return "вчера";
  return `${plural(days, ["день", "дня", "дней"])} назад`;
}

// «только что», «5 мин назад», «3 ч назад», «2 дня назад», дальше недели — «3 октября 2026»
export function timeAgo(iso: string): string {
  const date = new Date(iso);
  const minutes = Math.floor((Date.now() - date.getTime()) / 60_000);
  if (minutes < 1) return "только что";
  if (minutes < 60) return `${minutes} мин назад`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} ч назад`;
  const days = Math.floor(hours / 24);
  if (days <= 7) return `${plural(days, ["день", "дня", "дней"])} назад`;
  return new Intl.DateTimeFormat("ru", { day: "numeric", month: "long", year: "numeric" })
    .format(date)
    .replace(/\s*г\.$/, "");
}

// «сегодня», «завтра», «вчера», «18 дек»
export function nearDay(day: string, today: string): string {
  if (day === today) return "сегодня";
  if (day === addDays(today, 1)) return "завтра";
  if (day === addDays(today, -1)) return "вчера";
  return formatDay(day, { day: "numeric", month: "short" }).replace(".", "");
}

function toDate(day: string): Date {
  return new Date(`${day}T00:00:00Z`);
}

function formatDay(day: string, options: Intl.DateTimeFormatOptions): string {
  return new Intl.DateTimeFormat("ru", { ...options, timeZone: "UTC" }).format(toDate(day));
}
