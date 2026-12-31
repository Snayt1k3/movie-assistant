type Props = { label: string; onClick: () => void; path: string };

// Круглая кнопка со стрелкой: листать ряд или недели. path — контур для <svg viewBox="0 0 24 24">
export function ArrowButton({ label, onClick, path }: Props) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="bg-surface text-muted hover:text-text focus-visible:outline-accent grid size-11 cursor-pointer place-items-center rounded-full ring-1 ring-white/10 ring-inset focus-visible:outline-2 focus-visible:outline-offset-2"
    >
      <svg
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="size-4.5"
        aria-hidden="true"
      >
        <path d={path} />
      </svg>
    </button>
  );
}
