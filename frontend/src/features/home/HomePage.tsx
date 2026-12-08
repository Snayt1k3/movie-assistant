import { Link } from "react-router";

// Заглушка: содержимое главной ещё не придумано
export function HomePage() {
  return (
    <main className="flex min-h-[calc(100dvh-9rem)] flex-col items-center justify-center py-10 text-center">
      <Countdown />
      <h1 className="text-text mt-9 font-serif text-4xl md:text-5xl">Сеанс скоро начнётся</h1>
      <p className="mt-3 max-w-90 text-balance">
        Главную мы ещё собираем. Ваши фильмы и сериалы ждут в библиотеке.
      </p>
      <Link
        to="/library"
        className="rounded-control bg-accent text-on-accent hover:bg-accent-hover focus-visible:outline-accent mt-7 flex h-13 items-center px-6 text-[15px] font-bold transition-colors focus-visible:outline-2 focus-visible:outline-offset-3"
      >
        Открыть библиотеку
      </Link>
    </main>
  );
}

// Кадр обратного отсчёта, как на киноплёнке перед началом фильма
function Countdown() {
  return (
    <svg viewBox="0 0 320 220" className="w-full max-w-90" aria-hidden="true">
      <rect width="320" height="220" rx="14" className="fill-surface" />
      {/* Сектор, который «стрелка» уже прошла: от 12 до 4 часов */}
      <path d="M160 110V24A86 86 0 0 1 234.5 153z" className="fill-accent/20" />
      <g fill="none" strokeWidth="1.5" className="stroke-white/20">
        <path d="M0 110h320M160 0v220" />
        <circle cx="160" cy="110" r="86" />
        <circle cx="160" cy="110" r="74" />
      </g>
      <path d="M160 110 234.5 153" strokeWidth="2" className="stroke-accent" />
      <text
        x="160"
        y="110"
        dy="0.34em"
        textAnchor="middle"
        fontSize="124"
        className="fill-text font-serif"
      >
        3
      </text>
    </svg>
  );
}
