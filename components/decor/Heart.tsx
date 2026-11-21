"use client";

export type HeartProps = {
  /** px, or "inline" for 0.8em (the default) */
  size?: number | "inline";
  className?: string;
};

/**
 * Outline heart for annotations only (spec §7.9; at most 2 per page).
 * 2px stroke in --rose-fill, drawn slightly lopsided so it reads hand-made.
 */
export function Heart({ size = "inline", className }: HeartProps) {
  const dimension = size === "inline" ? "0.8em" : `${size}px`;
  return (
    <svg
      aria-hidden="true"
      focusable="false"
      className={className}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      style={{
        display: "inline-block",
        color: "var(--rose-fill)",
        width: dimension,
        height: dimension,
        verticalAlign: "-0.08em",
        overflow: "visible",
      }}
    >
      <path d="M12 20.4C7.6 17.3 3.4 13.9 3.4 9.3 3.4 6.6 5.4 4.6 7.9 4.6c1.7 0 3.1.9 4.1 2.5.9-1.6 2.4-2.6 4.2-2.6 2.5 0 4.4 2 4.4 4.7 0 4.7-4.2 8.2-8.6 11.2Z" />
    </svg>
  );
}
