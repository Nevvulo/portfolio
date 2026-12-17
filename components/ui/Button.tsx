"use client";

import Link from "next/link";
import {
  type AnchorHTMLAttributes,
  type ButtonHTMLAttributes,
  forwardRef,
  type ReactNode,
  type Ref,
} from "react";
import styled, { css } from "styled-components";
import { Sparkle } from "@/components/decor/Sparkle";
import { glassRim } from "./glass-rim";
import { isExternalHref, isPlainAnchorHref } from "./TextLink";

export type ButtonVariant = "primary" | "ghost" | "quiet";
export type ButtonSize = "md" | "sm";
export type ButtonTrailing = "arrow" | "external" | "download" | null;

export type ButtonProps = {
  variant?: ButtonVariant;
  size?: ButtonSize;
  /** Leading sparkle glyph; defaults to true for primary */
  sparkle?: boolean;
  /** Optional 14px leading icon (e.g. the Discord glyph on a ghost pill) */
  icon?: ReactNode;
  /** Trailing glyph; quiet buttons default to → (↗ when external, ↓ for a download link) */
  trailing?: ButtonTrailing;
} & (
  | ({ href: string; external?: boolean } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">)
  | ({ href?: undefined } & ButtonHTMLAttributes<HTMLButtonElement>)
);

type LinkButtonProps = Extract<ButtonProps, { href: string }>;

const isLinkProps = (props: ButtonProps): props is LinkButtonProps =>
  typeof props.href === "string";

const TRAILING_GLYPH: Record<Exclude<ButtonTrailing, null>, string> = {
  arrow: "→",
  external: "↗",
  download: "↓",
};

type Styling = { $variant: ButtonVariant; $size: ButtonSize };

/**
 * The site's three button recipes (spec §7.1):
 * - `primary`: the candy petal pill. One per viewport.
 * - `ghost`: liquid-glass pill (faint fill, top-lit rim), no backdrop-filter.
 * - `quiet`: text only, with the rosewater underline sweep and a nudging arrow.
 * With `href` it renders a link (next/link for app routes, <a> otherwise).
 */
export const Button = forwardRef<HTMLAnchorElement | HTMLButtonElement, ButtonProps>(
  function Button(props, ref) {
    const isLink = isLinkProps(props);
    const external = isLink ? (props.external ?? isExternalHref(props.href)) : false;
    const variant = props.variant ?? "primary";
    const size = props.size ?? "md";
    const showSparkle = props.sparkle ?? variant === "primary";
    const download = isLink && props.download !== undefined;
    const trailing =
      props.trailing !== undefined
        ? props.trailing
        : variant === "quiet"
          ? download
            ? "download"
            : external
              ? "external"
              : "arrow"
          : null;

    const content = (
      <>
        {showSparkle && (
          <SparkleSlot aria-hidden $variant={variant}>
            <Sparkle
              size={size === "sm" ? 10 : 11}
              tone={variant === "primary" ? "current" : "rose"}
            />
          </SparkleSlot>
        )}
        {props.icon && <IconSlot aria-hidden>{props.icon}</IconSlot>}
        <Label $variant={variant}>{props.children}</Label>
        {trailing && (
          <Trailing aria-hidden data-trailing={trailing}>
            {TRAILING_GLYPH[trailing]}
          </Trailing>
        )}
      </>
    );

    if (isLink) {
      const {
        variant: _v,
        size: _s,
        sparkle: _sp,
        icon: _i,
        trailing: _t,
        external: _e,
        href,
        target,
        rel,
        children: _c,
        ...anchorRest
      } = props;
      const linkRef = ref as Ref<HTMLAnchorElement>;

      if (external || download || isPlainAnchorHref(href)) {
        return (
          <StyledAnchor
            ref={linkRef}
            href={href}
            target={target ?? (external ? "_blank" : undefined)}
            rel={rel ?? (external ? "noreferrer" : undefined)}
            $variant={variant}
            $size={size}
            {...anchorRest}
          >
            {content}
          </StyledAnchor>
        );
      }

      return (
        <StyledLink
          ref={linkRef}
          href={href}
          target={target}
          rel={rel}
          $variant={variant}
          $size={size}
          {...anchorRest}
        >
          {content}
        </StyledLink>
      );
    }

    const {
      variant: _v,
      size: _s,
      sparkle: _sp,
      icon: _i,
      trailing: _t,
      href: _h,
      type,
      children: _c,
      ...buttonRest
    } = props;

    return (
      <StyledButton
        ref={ref as Ref<HTMLButtonElement>}
        type={type ?? "button"}
        $variant={variant}
        $size={size}
        {...buttonRest}
      >
        {content}
      </StyledButton>
    );
  },
);

// ---------------------------------------------------------------------------
// Parts
// ---------------------------------------------------------------------------

const SparkleSlot = styled.span<{ $variant: ButtonVariant }>`
  display: inline-flex;
  flex: none;
  opacity: ${(p) => (p.$variant === "primary" ? 0.7 : 1)};
  transition: transform var(--dur-petal) var(--ease-petal);
`;

const IconSlot = styled.span`
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: 14px;
  height: 14px;
  font-size: 14px;

  svg {
    width: 100%;
    height: 100%;
  }
`;

const Label = styled.span<{ $variant: ButtonVariant }>`
  ${(p) =>
    p.$variant === "quiet" &&
    css`
      /* 2px rosewater sweep under the label, drawn from the left on hover */
      &::after {
        content: "";
        position: absolute;
        left: 0;
        right: 0;
        bottom: -4px;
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

const Trailing = styled.span`
  display: inline-block;
  flex: none;
  transition: transform var(--dur-hover) var(--ease-silk);
`;

// ---------------------------------------------------------------------------
// Recipes
// ---------------------------------------------------------------------------

const pill = css<Styling>`
  height: ${(p) => (p.$size === "sm" ? "38px" : "46px")};
  padding: ${(p) => (p.$size === "sm" ? "0 16px" : "0 22px")};
  gap: 9px;
  border-radius: var(--r-pill);
  font-weight: 600;
`;

/* declared after the variant recipes so a press wins over the hover lift */
const pressed = css`
  &:active {
    transform: scale(0.97);
    transition-duration: var(--dur-press);
  }
`;

const primary = css`
  color: var(--on-candy);
  background: var(--grad-candy);
  border: 0;
  box-shadow: var(--candy-bevel);

  /* pre-painted glow; only its opacity animates */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: 0 12px 28px -8px var(--glow-rose);
    opacity: 0.6;
    transition: opacity var(--dur-hover) var(--ease-silk);
    pointer-events: none;
  }

  @media (hover: hover) {
    &:hover {
      transform: translateY(-2px);
    }

    &:hover::after {
      opacity: 1;
    }

    &:hover ${SparkleSlot} {
      transform: rotate(90deg) scale(1.15);
    }
  }

  /* the glow sinks under a press */
  &:active::after {
    opacity: 0.3;
    transition-duration: var(--dur-press);
  }
`;

const ghost = css`
  color: var(--ink);
  background: var(--ghost-fill);
  /* transparent: keeps the 1px box (nothing shifts); the rim below draws the edge */
  border: 1px solid transparent;
  box-shadow: var(--ghost-shadow);

  /* faint rose wash; opacity-only */
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    background: var(--rose-fill);
    opacity: 0;
    transition: opacity var(--dur-micro) var(--ease-silk);
    pointer-events: none;
  }

  /* liquid-glass rim, brightest along the top. No backdrop-filter: the
     intro ripple blurs these pills in. */
  &::after {
    ${glassRim}
    opacity: 0.85;
    transition: opacity var(--dur-micro) var(--ease-silk);
  }

  @media (hover: hover) {
    &:hover::before {
      opacity: 0.08;
    }

    &:hover::after {
      opacity: 1;
    }
  }

  @media (forced-colors: active) {
    border-color: ButtonText;
  }
`;

const quiet = css<Styling>`
  min-height: 32px;
  padding: 0;
  gap: 6px;
  font-weight: 500;
  color: var(--ink-muted);
  background: none;
  border: 0;

  @media (hover: hover) {
    &:hover {
      color: var(--ink);
    }

    &:hover ${Label}::after {
      transform: scaleX(1);
    }
  }

  &:focus-visible ${Label}::after {
    transform: scaleX(1);
  }
`;

const buttonStyles = css<Styling>`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  font-family: var(--font-sans);
  font-size: ${(p) => (p.$size === "sm" ? "13.5px" : "15px")};
  letter-spacing: -0.005em;
  line-height: 1;
  text-transform: lowercase;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  user-select: none;
  -webkit-tap-highlight-color: transparent;
  transition:
    transform var(--dur-hover) var(--ease-silk),
    color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk);

  /* content stacks above the hover wash */
  & > * {
    position: relative;
  }

  ${(p) => (p.$variant === "quiet" ? quiet : pill)}
  ${(p) => p.$variant === "primary" && primary}
  ${(p) => p.$variant === "ghost" && ghost}
  ${(p) => p.$variant !== "quiet" && pressed}

  /* the trailing glyph nudges the way it points */
  @media (hover: hover) {
    &:hover ${Trailing}[data-trailing="arrow"] {
      transform: translateX(4px);
    }

    &:hover ${Trailing}[data-trailing="external"] {
      transform: translate(2px, -2px);
    }

    &:hover ${Trailing}[data-trailing="download"] {
      transform: translateY(2px);
    }
  }

  &:disabled,
  &[aria-disabled="true"] {
    cursor: not-allowed;
    opacity: 0.5;
    transform: none;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    &:hover,
    &:active {
      transform: none;
    }

    ${SparkleSlot}, ${Trailing} {
      transition: none;
      transform: none !important;
    }
  }
`;

const StyledButton = styled.button<Styling>`
  ${buttonStyles}
`;

const StyledAnchor = styled.a<Styling>`
  ${buttonStyles}
`;

const StyledLink = styled(Link)<Styling>`
  ${buttonStyles}
`;
