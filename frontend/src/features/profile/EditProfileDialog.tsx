import { useEffect, useState } from "react";
import type { SubmitEvent } from "react";
import { updateMe } from "../../api/users";
import type { User } from "../../api/types";
import { Avatar } from "../../components/Avatar";
import { Button } from "../../components/Button";
import { Dialog } from "../../components/Dialog";
import { Field } from "../../components/Field";
import { TimezonePicker } from "./TimezonePicker";
import {
  DISPLAY_NAME_MAX,
  changes,
  initialValues,
  isHttpUrl,
  locales,
  usernameRule,
  validate,
  visibilityOptions,
} from "./editProfile";
import type { EditErrors, EditField, EditValues } from "./editProfile";

type Props = {
  user: User;
  focus?: EditField; // куда поставить курсор при открытии: «Выбрать имя» ведёт в @имя
  onSaved: (user: User) => void;
  onClose: () => void;
};

// Порядок полей на экране: к первой ошибке переводим фокус
const fieldOrder: EditField[] = ["avatar_url", "display_name", "username"];

export function EditProfileDialog({ user, focus = "display_name", onSaved, onClose }: Props) {
  const [values, setValues] = useState<EditValues>(() => initialValues(user));
  const [errors, setErrors] = useState<EditErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // Не autoFocus: React ставит фокус до showModal(), а showModal() переносит его на первую кнопку.
  // Эффект дочернего компонента срабатывает уже после открытия окна.
  useEffect(() => {
    document.getElementById(`edit-${focus}`)?.focus();
  }, [focus]);

  function set<K extends EditField>(name: K, value: EditValues[K]) {
    setValues((prev) => ({ ...prev, [name]: value }));
    // Поле исправляют — старая ошибка больше не про него
    setErrors((prev) => ({ ...prev, [name]: undefined }));
  }

  async function handleSubmit(e: SubmitEvent<HTMLFormElement>) {
    e.preventDefault();
    if (saving) return;
    setFormError(null);

    const found = validate(values);
    if (Object.keys(found).length > 0) {
      setErrors(found);
      focusFirstError(found);
      return;
    }
    const body = changes(user, values);
    if (Object.keys(body).length === 0) {
      onClose(); // ничего не поменяли
      return;
    }

    setSaving(true);
    const r = await updateMe(body);
    setSaving(false);
    switch (r.kind) {
      case "ok":
        onSaved(r.user);
        return;
      case "username_taken":
        setErrors({ username: "Имя уже занято." });
        focusFirstError({ username: "" });
        return;
      case "invalid": {
        const serverErrors: EditErrors = {};
        for (const field of r.fields) {
          if (isEditField(field)) serverErrors[field] = "Сервер не принял это значение.";
        }
        setErrors(serverErrors);
        setFormError("Проверьте поля формы.");
        return;
      }
      case "error":
        console.error(r.message);
        setFormError("Не удалось сохранить. Проверьте интернет и попробуйте ещё раз.");
        return;
      default: {
        const _exhaustive: never = r;
        return _exhaustive;
      }
    }
  }

  const nameLength = Array.from(values.display_name.trim()).length;

  return (
    <Dialog labelledBy="edit-profile-title" size="lg" onClose={onClose}>
      <form
        noValidate // проверяем сами и показываем ошибки по-русски
        onSubmit={(e) => void handleSubmit(e)}
        className="flex h-full flex-col sm:max-h-[calc(100dvh-4rem)]"
      >
        <div className="flex items-center justify-between gap-4 px-5 pt-5 pb-4 sm:px-8 sm:pt-7 sm:pb-5">
          <h2
            id="edit-profile-title"
            className="text-text font-serif text-[30px] leading-none sm:text-[38px]"
          >
            Редактировать профиль
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Закрыть"
            className="bg-raised hover:text-text focus-visible:outline-accent grid size-11 shrink-0 cursor-pointer place-items-center rounded-xl focus-visible:outline-2"
          >
            <svg
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              className="size-4.5"
              aria-hidden="true"
            >
              <path d="M18 6 6 18M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Прокручивается только середина: заголовок и кнопки всегда на виду.
            relative — чтобы скрытые радиокнопки (absolute) не растягивали само окно */}
        <div className="relative min-h-0 flex-1 space-y-6.5 overflow-y-auto px-5 pt-2 pb-7 sm:px-8">
          <AvatarField
            user={user}
            values={values}
            error={errors.avatar_url}
            onChange={(value) => set("avatar_url", value)}
          />

          <div className="grid gap-5 sm:grid-cols-2">
            <Field
              id="edit-display_name"
              label="Отображаемое имя"
              counter={`${nameLength} / ${DISPLAY_NAME_MAX}`}
              hint="Видно всем, можно на русском"
              error={errors.display_name}
              value={values.display_name}
              onChange={(e) => set("display_name", e.target.value)}
              autoComplete="name"
              maxLength={DISPLAY_NAME_MAX + 10} // запас: лишнее покажет ошибка, а не обрезка
            />
            <Field
              id="edit-username"
              label="Имя пользователя"
              prefix="@"
              hint={
                values.username === "" ? "Без имени профиль открывается по номеру" : usernameRule
              }
              error={errors.username}
              value={values.username}
              onChange={(e) => set("username", e.target.value)}
              autoComplete="username"
              autoCapitalize="none"
              spellCheck={false}
              maxLength={40}
            />
          </div>

          <div className="grid gap-5 sm:grid-cols-2">
            <label className="text-muted block text-sm font-medium">
              Язык интерфейса
              <span className="relative mt-2 block">
                <select
                  value={values.locale}
                  onChange={(e) => set("locale", e.target.value)}
                  className="rounded-control bg-raised text-text ring-faint focus:ring-accent block h-13 w-full cursor-pointer appearance-none pr-11 pl-4 text-base ring-1 outline-hidden ring-inset focus:ring-2"
                >
                  {locales.map((locale) => (
                    <option key={locale.value} value={locale.value}>
                      {locale.label}
                    </option>
                  ))}
                  {!locales.some((locale) => locale.value === values.locale) && (
                    <option value={values.locale}>{values.locale}</option>
                  )}
                </select>
                <svg
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  className="text-subtle pointer-events-none absolute top-1/2 right-4 size-4.5 -translate-y-1/2"
                  aria-hidden="true"
                >
                  <path d="m6 9 6 6 6-6" />
                </svg>
              </span>
            </label>
            <TimezonePicker value={values.timezone} onChange={(value) => set("timezone", value)} />
          </div>

          <fieldset>
            <legend className="text-muted mb-2.5 text-sm font-medium">Кто видит профиль</legend>
            <div className="space-y-2.5">
              {visibilityOptions.map((option) => (
                <label
                  key={option.value}
                  className="group rounded-control bg-raised has-checked:bg-accent/7 has-checked:ring-accent has-focus-visible:outline-accent flex cursor-pointer items-center gap-3.5 px-4 py-3.5 ring-1 ring-white/8 ring-inset has-checked:ring-[1.5px] has-focus-visible:outline-2 has-focus-visible:outline-offset-2"
                >
                  <input
                    type="radio"
                    name="profile_visibility"
                    value={option.value}
                    checked={values.profile_visibility === option.value}
                    onChange={() => set("profile_visibility", option.value)}
                    className="sr-only"
                  />
                  <span
                    aria-hidden="true"
                    className="border-faint group-has-checked:border-accent size-5 shrink-0 rounded-full border-2 group-has-checked:border-6"
                  />
                  <span
                    aria-hidden="true"
                    className="bg-tag text-subtle group-has-checked:text-accent rounded-thumb grid size-9 shrink-0 place-items-center"
                  >
                    <svg
                      viewBox="0 0 24 24"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      className="size-4.5"
                    >
                      <path d={option.icon} />
                    </svg>
                  </span>
                  <span className="min-w-0">
                    <span className="text-text block text-[15px] font-bold">{option.title}</span>
                    <span className="block text-[13px]">{option.text}</span>
                  </span>
                </label>
              ))}
            </div>
          </fieldset>

          <label className="rounded-control bg-raised has-focus-visible:outline-accent flex cursor-pointer items-center gap-3.5 px-4 py-3.5 ring-1 ring-white/8 ring-inset has-focus-visible:outline-2 has-focus-visible:outline-offset-2">
            <input
              type="checkbox"
              checked={values.notify_releases}
              onChange={(e) => set("notify_releases", e.target.checked)}
              className="accent-accent size-5 shrink-0 outline-hidden"
            />
            <span className="min-w-0">
              <span className="text-text block text-[15px] font-bold">Уведомлять о выходе</span>
              <span className="block text-[13px]">
                Новые серии из «Смотрю», премьеры сезонов и фильмов из «Запланировано»
              </span>
            </span>
          </label>
        </div>

        <div className="border-line flex flex-col gap-3 border-t px-5 pt-4 pb-5 sm:flex-row sm:items-center sm:justify-end sm:px-8 sm:pt-5 sm:pb-7">
          {formError !== null && (
            <p role="alert" className="text-danger text-sm sm:mr-auto">
              {formError}
            </p>
          )}
          <div className="flex gap-3">
            <div className="flex-1 sm:flex-none">
              <Button type="button" variant="ghost" onClick={onClose}>
                Отмена
              </Button>
            </div>
            <div className="flex-1 sm:flex-none">
              <Button type="submit" disabled={saving}>
                {saving ? "Сохраняем…" : "Сохранить"}
              </Button>
            </div>
          </div>
        </div>
      </form>
    </Dialog>
  );
}

type AvatarFieldProps = {
  user: User;
  values: EditValues;
  error: string | undefined;
  onChange: (value: string) => void;
};

type Preview = "empty" | "loading" | "ok" | "broken";

// Ссылка на аватар с живым превью: картинку пробуем загрузить через полсекунды после набора
function AvatarField({ user, values, error, onChange }: AvatarFieldProps) {
  const url = values.avatar_url.trim();
  const usable = url !== "" && isHttpUrl(url);
  const [checked, setChecked] = useState<{ url: string; ok: boolean } | null>(null);

  useEffect(() => {
    if (!usable) return;
    let cancelled = false;
    const timer = setTimeout(() => {
      const img = new Image();
      img.onload = () => {
        if (!cancelled) setChecked({ url, ok: true });
      };
      img.onerror = () => {
        if (!cancelled) setChecked({ url, ok: false });
      };
      img.src = url;
    }, 500);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [url, usable]);

  // Результат проверки относится только к той ссылке, которую проверяли
  const preview: Preview = !usable
    ? "empty"
    : checked === null || checked.url !== url
      ? "loading"
      : checked.ok
        ? "ok"
        : "broken";

  const previewUser = {
    id: user.id,
    display_name: values.display_name.trim() === "" ? user.display_name : values.display_name,
    avatar_url: preview === "ok" ? url : null,
  };

  return (
    <div className="flex flex-col items-center gap-4 sm:flex-row sm:items-start sm:gap-5">
      <span className="outline-accent/45 mt-1 shrink-0 rounded-full outline-1 outline-offset-3">
        {/* key: новая ссылка — новая картинка, без «застрявшего» флага ошибки */}
        <Avatar key={previewUser.avatar_url ?? "none"} user={previewUser} size="preview" />
      </span>
      <div className="w-full min-w-0 flex-1">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <Field
              id="edit-avatar_url"
              label="Ссылка на аватар"
              type="url"
              inputMode="url"
              placeholder="https://…"
              value={values.avatar_url}
              error={error}
              onChange={(e) => onChange(e.target.value)}
              autoCapitalize="none"
              spellCheck={false}
            />
          </div>
          {values.avatar_url !== "" && (
            <button
              type="button"
              onClick={() => onChange("")}
              // mt-7 — высота подписи над полем: кнопка встаёт вровень с полем
              className="hover:text-text focus-visible:outline-accent mt-7 h-13 shrink-0 cursor-pointer rounded-xl px-3 text-sm font-bold focus-visible:outline-2"
            >
              Убрать
            </button>
          )}
        </div>
        {error === undefined && <PreviewNote preview={preview} />}
      </div>
    </div>
  );
}

function PreviewNote({ preview }: { preview: Preview }) {
  switch (preview) {
    case "empty":
      return <p className="text-subtle mt-2 text-sm">Без картинки будет цветная заглушка.</p>;
    case "loading":
      return <p className="text-subtle mt-2 text-sm">Проверяем картинку…</p>;
    case "ok":
      return (
        <p className="text-success mt-2 text-sm">Картинка загрузилась — так её увидят другие.</p>
      );
    case "broken":
      return (
        <p className="text-danger mt-2 text-sm">
          По ссылке не открывается картинка. Сохранить можно, но вместо неё будет заглушка.
        </p>
      );
    default: {
      const _exhaustive: never = preview;
      return _exhaustive;
    }
  }
}

function isEditField(name: string): name is EditField {
  return [
    "display_name",
    "username",
    "avatar_url",
    "locale",
    "timezone",
    "profile_visibility",
    "notify_releases",
  ].includes(name);
}

function focusFirstError(errors: EditErrors) {
  const field = fieldOrder.find((name) => errors[name] !== undefined);
  if (field !== undefined) document.getElementById(`edit-${field}`)?.focus();
}
