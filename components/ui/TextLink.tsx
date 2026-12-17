"use client";

import Link from "next/link";
import type { AnchorHTMLAttributes, ReactNode } from "react";
import styled, { css } from "styled-components";

export type TextLinkVariant = "prose" | "standalone";

export type TextLinkProps = {
  href: string;
  variant?: TextLinkVariant;
  /** Opens in a new tab with ↗; defaults to true for http(s) URLs */
  external?: boolean;
  children: ReactNode;
} & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">;

/** Absolute http(s) URL */
export const isExternalHref = (href: string) => /^https?:\/\//i.test(href);

/**
 * Hrefs that must stay a plain <a> rather than a client-side route: other
 * origins, in-page anchors, mailto/tel, and static files such as /resume.pdf.
 */
export const isPlainAnchorHref = (href: string) =>
  isExternalHref(href) ||
  /^(#|mailto:|tel:)/i.test(href) ||
  /\.(pdf|zip|txt|csv|json|xml|ics|vcf|png|jpe?g|gif|webp|avif|svg|mp3|mp4|webm)([?#].*)?$/i.test(
    href,
  );

const TRAILING_GLYPH = /\s*([→↗↓])\s*$/;

/** "read everything →" → ["read everything", "→"] so the arrow can nudge on hover */
function splitTrailingGlyph(children: ReactNode): [ReactNode, string | null] {
  if (typeof children !== "string") return [children, null];
  const match = children.match(TRAILING_GLYPH);
  if (!match || match.index === undefined) return [children, null];
  return [children.slice(0, match.index), match[1] ?? null];
}

/**
 * Inline links. `prose` sits in running text (ink + wavy rose underline);
 * `standalone` is a rose call-to-read with the rosewater underline sweep.
 */
export function TextLink({
  href,
  variant = "prose",
  external,
  children,
  target,
  rel,
  ...rest
}: TextLinkProps) {
  const isExternal = external ?? isExternalHref(href);
  const [label, glyph] = variant === "standalone" ? splitTrailingGlyph(children) : [children, null];

  const content = (
    <>
      <Label $variant={variant}>{label}</Label>
      {glyph && glyph !== "↗" && <Arrow aria-hidden>{glyph}</Arrow>}
      {(isExternal || glyph === "↗") && <ExternalGlyph aria-hidden>↗</ExternalGlyph>}
    </>
  );

  if (isExternal || isPlainAnchorHref(href)) {
    return (
      <StyledAnchor
        href={href}
        $variant={variant}
        target={target ?? (isExternal ? "_blank" : undefined)}
        rel={rel ?? (isExternal ? "noreferrer" : undefined)}
        {...rest}
      >
        {content}
      </StyledAnchor>
    );
  }

  return (
    <StyledLink href={href} $variant={variant} target={target} rel={rel} {...rest}>
      {content}
    </StyledLink>
  );
}

const Label = styled.span<{ $variant: TextLinkVariant }>`
  ${(p) =>
    p.$variant === "standalone" &&
    css`
      position: relative;

      /* 2px rosewater sweep, drawn from the left on hover */
      &::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        bottom: -3px;
        height: 2px;
        border-radius: 2px;
        background: var(--grad-rosewater);
        transform: scaleX(0);
        transform-origin: left center;
        transition: transform var(--dur-hover) var(--ease-silk);
        pointer-events: none;
      }
    `}
`;

const Arrow = styled.span`
  display: inline-block;
  margin-left: 0.3em;
  transition: transform var(--dur-hover) var(--ease-silk);
`;

const ExternalGlyph = styled.span`
  /* inline-block: keeps the prose underline off the glyph */
  display: inline-block;
  margin-left: 0.18em;
  font-size: 0.8em;
  color: var(--ink-faint);
  text-decoration: none;
  transition: transform var(--dur-hover) var(--ease-silk);
`;

const linkStyles = css<{ $variant: TextLinkVariant }>`
  ${(p) =>
    p.$variant === "prose"
      ? css`
          color: var(--ink);
          text-decoration-line: underline;
          text-decoration-style: wavy;
          text-decoration-thickness: 1.5px;
          text-underline-offset: 4px;
          text-decoration-color: color-mix(in srgb, var(--rose-fill) 50%, transparent);
          transition: text-decoration-color var(--dur-micro) var(--ease-silk);

          &:hover {
            text-decoration-color: var(--rose-fill);
          }
        `
      : css`
          display: inline-flex;
          align-items: baseline;
          color: var(--rose);
          font-weight: 500;
          text-decoration: none;

          @media (hover: hover) {
            &:hover ${Label}::after {
              transform: scaleX(1);
            }

            &:hover ${Arrow} {
              transform: translateX(4px);
            }

            &:hover ${ExternalGlyph} {
              transform: translate(2px, -2px);
            }
          }

          &:focus-visible ${Label}::after {
            transform: scaleX(1);
          }

          @media (prefers-reduced-motion: reduce) {
            ${Arrow}, ${ExternalGlyph} {
              transition: none;
            }

            &:hover ${Arrow}, &:hover ${ExternalGlyph} {
              transform: none;
            }
          }
        `}
`;

const StyledAnchor = styled.a<{ $variant: TextLinkVariant }>`
  ${linkStyles}
`;

const StyledLink = styled(Link)<{ $variant: TextLinkVariant }>`
  ${linkStyles}
`;
