type Props = { compact?: boolean }; // compact — на телефоне только значок

export function Logo({ compact = false }: Props) {
  return (
    <div className="text-text flex items-center gap-2.5 font-serif text-[25px]">
      <svg
        className="text-accent size-6"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <rect x="3" y="4" width="18" height="16" rx="2.5" />
        <path d="M3 9h18M3 15h18M8 4v16M16 4v16" />
      </svg>
      <span className={compact ? "hidden sm:inline" : undefined}>Сеанс</span>
    </div>
  );
}
