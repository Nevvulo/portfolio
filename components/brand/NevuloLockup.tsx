"use client";

import Link from "next/link";
import styled, { css } from "styled-components";
import { NevuloWordmark } from "./NevuloWordmark";
import { SkullMark } from "./SkullMark";

export type NevuloLockupProps = {
  /** Wordmark text size in px; the skull matches it */
  size: number;
  href?: string;
  className?: string;
};

/**
 * Skull + the vector "nevulo" wordmark, both in --grad-wordmark. Used by the
 * nav (page variant), the support title and the colophon. Font-free, so it
 * never flashes a fallback face. With `href` it becomes a link.
 */
export function NevuloLockup({ size, href, className }: NevuloLockupProps) {
  const content = (
    <>
      <SkullMark size="1em" />
      <NevuloWordmark decorative={Boolean(href)} />
    </>
  );

  if (href) {
    return (
      <LockupLink href={href} className={className} $size={size} aria-label="nevulo, home">
        {content}
      </LockupLink>
    );
  }

  return (
    <LockupStatic className={className} $size={size}>
      {content}
    </LockupStatic>
  );
}

const lockup = css<{ $size: number }>`
  display: inline-flex;
  align-items: center;
  gap: 0.45em;
  font-size: ${(p) => p.$size}px;
  line-height: 1;
  color: var(--ink);
  white-space: nowrap;
`;

const LockupStatic = styled.span<{ $size: number }>`
  ${lockup}
`;

const LockupLink = styled(Link)<{ $size: number }>`
  ${lockup}
  text-decoration: none;
  border-radius: var(--r-sm);
  transition: opacity var(--dur-micro) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      opacity: 0.82;
    }
  }
`;
