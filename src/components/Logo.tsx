const MARK =
  "M192.25 53.75Q195.78 50.22 192.17 46.76A110 110 0 1 0 192.17 209.24Q195.78 205.78 192.25 202.25L159.72 169.72Q156.18 166.18 152.49 169.55A54 54 0 1 1 152.49 86.45Q156.18 89.82 159.72 86.28ZM94 112a22 22 0 1 1 44 0a22 22 0 1 1 -44 0ZM172 97.83A5 5 0 0 1 179.1 93.29L244.21 123.46A5 5 0 0 1 244.21 132.54L179.1 162.71A5 5 0 0 1 172 158.17Z";

/** A C that is a penguin's head, with a play button for a beak. */
export function Mark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 256 256" aria-hidden>
      <path fill="var(--accent)" d={MARK} />
    </svg>
  );
}

/** Mark and name. */
export function Logo({ height = 28 }: { height?: number }) {
  return (
    <span className="logo">
      <Mark size={height} />
      Clipguin
    </span>
  );
}

/** The logo's play triangle, used wherever the UI points at a moment. */
export function PlayMark({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 16 16" aria-hidden>
      <path fill="currentColor" stroke="currentColor" strokeWidth="2" strokeLinejoin="round" d="M3.5 2.5v11l9.5-5.5z" />
    </svg>
  );
}
