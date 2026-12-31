import { useState } from "react";
import type { LibraryItem, Review, ReviewSaved, TitleFull } from "../../api/types";
import { Button } from "../../components/Button";
import { ReviewCard } from "./ReviewCard";
import { ReviewDialog } from "./ReviewDialog";
import { ReviewList } from "./ReviewList";

type Props = {
  title: TitleFull;
  review: Review | null; // своя
  entry: LibraryItem | null; // из неё берётся текущая оценка
  onSaved: (saved: ReviewSaved) => void;
  onDeleted: () => void;
};

// Блок рецензий на странице тайтла: своя сверху, под ней чужие
export function TitleReviews({ title, review, entry, onSaved, onDeleted }: Props) {
  const [writing, setWriting] = useState(false);

  return (
    <section aria-labelledby="reviews-heading" className="relative mt-16 md:mt-20">
      <h2 id="reviews-heading" className="text-text font-serif text-4xl leading-none md:text-5xl">
        Рецензии
      </h2>

      <div className="mt-6 max-w-180 md:mt-8">
        {review !== null ? (
          <ReviewCard review={review} heading="author" onEdit={() => setWriting(true)} />
        ) : (
          <WriteCard onWrite={() => setWriting(true)} />
        )}
      </div>

      <h3 className="text-text mt-12 mb-5 text-lg font-bold">Что пишут другие</h3>
      <ReviewList
        source={{ kind: "title", titleId: title.id }}
        heading="author"
        editable={false}
        empty={<p>Других рецензий пока нет.</p>}
      />

      {writing && (
        <ReviewDialog
          title={title}
          review={review}
          rating={entry?.rating ?? null}
          onSaved={(saved) => {
            setWriting(false);
            onSaved(saved);
          }}
          onDeleted={() => {
            setWriting(false);
            onDeleted();
          }}
          onClose={() => setWriting(false)}
        />
      )}
    </section>
  );
}

function WriteCard({ onWrite }: { onWrite: () => void }) {
  return (
    <div className="bg-surface rounded-card flex flex-col items-start gap-4 p-6 ring-1 ring-white/6 ring-inset sm:flex-row sm:items-center">
      <span
        aria-hidden="true"
        className="bg-accent/12 text-accent grid size-13 shrink-0 place-items-center rounded-full"
      >
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="size-5.5"
        >
          <path d="M17 3a2.85 2.83 0 1 1 4 4L7.5 20.5 2 22l1.5-5.5Z" />
        </svg>
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-text font-serif text-[26px] leading-tight">Поделитесь мнением</p>
        <p className="mt-1 text-sm">Что зацепило, что нет — пара абзацев для друзей и себя.</p>
      </div>
      <Button type="button" fullWidth={false} onClick={onWrite}>
        Написать рецензию
      </Button>
    </div>
  );
}
