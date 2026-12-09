import { useState } from "react";

type Props = {
  path: string | null;
  title: string;
  small?: boolean; // миниатюра в списке: название рядом, на заглушке ему нет места
};

export function Poster({ path, title, small = false }: Props) {
  const [failed, setFailed] = useState(false);

  if (path === null || failed) return <PosterPlaceholder title={title} small={small} />;

  return (
    <img
      src={`https://image.tmdb.org/t/p/${small ? "w154" : "w342"}${path}`}
      alt="" // название написано рядом
      loading="lazy"
      onError={() => setFailed(true)}
      className="bg-raised size-full object-cover"
    />
  );
}

// Нет постера: значок плёнки, название и подпись «Сеанс» по центру, мелкая точечная текстура.
// Размер текста подстраивается под ширину заглушки (container query): одна и та же заглушка
// стоит в сетке на телефоне (~100px), на десктопе (~180px) и на странице тайтла.
function PosterPlaceholder({ title, small }: { title: string; small: boolean }) {
  return (
    <div
      aria-hidden="true"
      className="bg-sunken @container relative flex size-full flex-col items-center justify-center gap-3 overflow-hidden p-3 text-center"
    >
      <span className="absolute inset-0 bg-[radial-gradient(rgba(255,255,255,.05)_.7px,transparent_1px)] bg-size-[3px_3px]" />
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="text-faint relative size-5 shrink-0 @[12rem]:size-6"
      >
        <rect x="2" y="2" width="20" height="20" rx="2.18" />
        <path d="M7 2v20M17 2v20M2 12h20M2 7h5M2 17h5M17 17h5M17 7h5" />
      </svg>
      {!small && (
        <>
          <span className="text-text relative line-clamp-4 font-serif text-base leading-[1.05] break-words @[8rem]:text-xl @[10rem]:text-[26px] @[16rem]:text-4xl">
            {title}
          </span>
          <span className="text-accent relative hidden text-[10px] font-bold tracking-[.2em] uppercase @[8rem]:block">
            Сеанс
          </span>
        </>
      )}
    </div>
  );
}
