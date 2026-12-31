type Props = { small?: boolean };

export function ProBadge({ small = false }: Props) {
  return (
    <span
      className={
        small
          ? "text-accent bg-accent/8 ring-accent/50 inline-flex h-5.5 shrink-0 items-center gap-1 rounded-full px-2 text-[10px] font-extrabold tracking-widest ring-1 ring-inset"
          : "text-accent bg-accent/8 ring-accent/50 inline-flex h-7 shrink-0 items-center gap-1.5 rounded-full px-3 text-xs font-extrabold tracking-[.12em] ring-1 ring-inset"
      }
    >
      <svg
        viewBox="0 0 24 24"
        fill="currentColor"
        className={small ? "size-2.5" : "size-3"}
        aria-hidden="true"
      >
        <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
      </svg>
      PRO
    </span>
  );
}
