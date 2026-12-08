import { useState } from "react";

type Props = {
  path: string | null;
  title: string;
  small?: boolean; // миниатюра в списке: название рядом, на заглушке ему нет места
};

export function Poster({ path, title, small = false }: Props) {
  const [failed, setFailed] = useState(false);

  if (path === null || failed) {
    return (
      <div
        aria-hidden="true"
        className="bg-raised text-muted flex size-full items-end p-3 font-serif text-xl leading-tight break-words"
      >
        {!small && <span className="line-clamp-5">{title}</span>}
      </div>
    );
  }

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
