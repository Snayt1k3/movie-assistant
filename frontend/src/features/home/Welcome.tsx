import { Button } from "../../components/Button";
import { ButtonLink } from "../../components/ButtonLink";
import { focusSearch } from "../search/focusSearch";

const steps = [
  { title: "Добавьте первый тайтл", text: "Фильм, сериал или аниме — через поиск в шапке" },
  { title: "Поставьте статус «Смотрю»", text: "Сериал появится здесь, на главной" },
  { title: "Отмечайте серии", text: "Сеанс запомнит, на какой вы остановились" },
];

// Первый вход: в библиотеке ещё ничего нет
export function Welcome({ name }: { name: string }) {
  return (
    <section className="rounded-card bg-surface relative grid items-center gap-8 overflow-hidden bg-[radial-gradient(700px_340px_at_85%_0%,rgba(233,177,90,.14),transparent_70%)] p-6 ring-1 ring-white/6 ring-inset sm:p-8 lg:grid-cols-[minmax(0,1fr)_400px] lg:gap-12 lg:px-12 lg:py-11">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.05)_.7px,transparent_1px)] bg-size-[3px_3px]"
      />
      <div className="relative">
        <p className="text-accent text-xs font-semibold tracking-[.16em] uppercase">Первый сеанс</p>
        <h1 className="text-text mt-4 font-serif text-[44px] leading-none break-words lg:text-6xl">
          Добро пожаловать, {name}
        </h1>
        <p className="mt-4 max-w-120 leading-relaxed">
          Здесь будет серия, на которой вы остановились, и календарь новых серий.
        </p>
        <div className="mt-6">
          <Button type="button" fullWidth={false} onClick={focusSearch}>
            Найти первый тайтл
          </Button>
        </div>
      </div>
      <ol className="bg-bg/45 divide-line rounded-tile relative divide-y px-4 ring-1 ring-white/6 ring-inset">
        {steps.map((step, i) => (
          <li key={step.title} className="flex items-center gap-3.5 py-3.5">
            <span
              aria-hidden="true"
              className="grid size-8 shrink-0 place-items-center rounded-full text-[13px] font-extrabold ring-[1.5px] ring-white/20 ring-inset"
            >
              {i + 1}
            </span>
            <span>
              <span className="text-text block text-[15px] font-bold">{step.title}</span>
              <span className="text-subtle mt-0.5 block text-[13px]">{step.text}</span>
            </span>
          </li>
        ))}
      </ol>
    </section>
  );
}

// Библиотека не пуста, но отметить нечего: всё вышедшее просмотрено или ничего не смотрят
export function NothingNext() {
  return (
    <section className="rounded-card bg-surface flex flex-col items-center gap-3 px-6 py-12 text-center ring-1 ring-white/6 ring-inset md:py-16">
      <h2 className="text-text font-serif text-3xl leading-tight md:text-4xl">
        Пока нечего продолжать
      </h2>
      <p className="max-w-110 text-sm leading-relaxed md:text-[15px]">
        Сериалы из «Смотрю» появятся здесь, как только выйдет новая серия. А пока можно начать
        что-нибудь из запланированного.
      </p>
      <div className="mt-2">
        <ButtonLink to="/library?tab=planned">Открыть запланированное</ButtonLink>
      </div>
    </section>
  );
}
