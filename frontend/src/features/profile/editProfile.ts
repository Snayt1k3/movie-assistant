import type { User, UserUpdate, Visibility } from "../../api/types";

// Значения полей формы: пустая строка — «нет значения»
export type EditValues = {
  display_name: string;
  username: string;
  avatar_url: string;
  locale: string;
  timezone: string;
  profile_visibility: Visibility;
  notify_releases: boolean;
};

export type EditField = keyof EditValues;
export type EditErrors = Partial<Record<EditField, string>>;

export const DISPLAY_NAME_MAX = 64;

// Как на сервере (USERNAME_PATTERN): первая — латинская буква, дальше латиница, цифры и «_»
const USERNAME_RE = /^[A-Za-z][A-Za-z0-9_]{2,31}$/;

export const usernameRule = "Латиница, цифры и «_», от 3 до 32 символов, первая — буква.";

export function initialValues(user: User): EditValues {
  return {
    display_name: user.display_name,
    username: user.username ?? "",
    avatar_url: user.avatar_url ?? "",
    locale: user.locale,
    timezone: user.timezone,
    profile_visibility: user.profile_visibility,
    notify_releases: user.notify_releases,
  };
}

export function validate(values: EditValues): EditErrors {
  const errors: EditErrors = {};
  const name = values.display_name.trim();
  if (name === "") errors.display_name = "Введите имя.";
  else if (name.length > DISPLAY_NAME_MAX)
    errors.display_name = `Не длиннее ${DISPLAY_NAME_MAX} символов.`;

  const username = values.username.trim();
  if (username !== "" && !USERNAME_RE.test(username)) errors.username = usernameRule;

  const avatar = values.avatar_url.trim();
  if (avatar !== "" && !isHttpUrl(avatar)) {
    errors.avatar_url = "Нужна ссылка, начинающаяся с http:// или https://.";
  }
  return errors;
}

// Только изменённые поля: PATCH меняет то, что передали.
// Пустые @имя и ссылка на аватар → null (убрать); имя без пробелов по краям.
export function changes(user: User, values: EditValues): UserUpdate {
  const body: UserUpdate = {};
  const name = values.display_name.trim();
  if (name !== user.display_name) body.display_name = name;

  const username = emptyToNull(values.username);
  if (username !== user.username) body.username = username;

  const avatar = emptyToNull(values.avatar_url);
  if (avatar !== user.avatar_url) body.avatar_url = avatar;

  if (values.locale !== user.locale) body.locale = values.locale;
  if (values.timezone !== user.timezone) body.timezone = values.timezone;
  if (values.profile_visibility !== user.profile_visibility) {
    body.profile_visibility = values.profile_visibility;
  }
  if (values.notify_releases !== user.notify_releases) {
    body.notify_releases = values.notify_releases;
  }
  return body;
}

export function isHttpUrl(value: string): boolean {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function emptyToNull(value: string): string | null {
  const trimmed = value.trim();
  return trimmed === "" ? null : trimmed;
}

export const visibilityOptions: { value: Visibility; title: string; text: string; icon: string }[] =
  [
    {
      value: "public",
      title: "Публичный",
      text: "Профиль и библиотеку видят все",
      icon: "M2 12s3-7 10-7 10 7 10 7-3 7-10 7-10-7-10-7Z M12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6",
    },
    {
      value: "followers",
      title: "Только подписчики",
      text: "Остальные увидят имя и аватар, но не библиотеку",
      icon: "M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2 M9 3a4 4 0 1 0 0 8 4 4 0 0 0 0-8 M22 21v-2a4 4 0 0 0-3-3.87 M16 3.13a4 4 0 0 1 0 7.75",
    },
    {
      value: "private",
      title: "Скрытый",
      text: "Статистику и библиотеку видите только вы",
      icon: "M5 11h14a2 2 0 0 1 2 2v7a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2Z M7 11V7a5 5 0 0 1 10 0v4",
    },
  ];

// Язык интерфейса. Сам интерфейс пока только на русском — значение хранится на будущее
export const locales: { value: string; label: string }[] = [
  { value: "ru", label: "Русский" },
  { value: "en", label: "English" },
];
