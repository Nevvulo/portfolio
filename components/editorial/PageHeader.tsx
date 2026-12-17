"use client";

import type { ReactNode } from "react";
import styled, { css } from "styled-components";
import { Annotation } from "@/components/decor/Annotation";
import { FadeUp } from "@/components/motion/FadeUp";
import { RiseWords } from "@/components/motion/RiseWords";

export type PageHeaderProps = {
  title: string;
  annotation?: string;
  lede?: ReactNode;
  actions?: ReactNode;
  align?: "start" | "center";
};

/**
 * The page masthead for every non-home page (spec §10.1) and the page-entrance
 * choreography (§5.4): annotation at 0ms (FadeUp sm + tilt), H1 per-word rise
 * at 80ms, lede at 260ms, actions at 340ms — all on mount. The page's first
 * content block follows at 420ms (callers: FadeUpGroup immediate baseDelay 420).
 *
 * Its column matches SiteNav's: `min(100% − 2 × gutter, --col-wide)`, centred.
 */
export function PageHeader({ title, annotation, lede, actions, align = "start" }: PageHeaderProps) {
  return (
    <Root $align={align}>
      {annotation && (
        <AnnotationRow>
          <Annotation immediate>{annotation}</Annotation>
        </AnnotationRow>
      )}
      <Title>
        <RiseWords as="h1" text={title} immediate delay={80} />
      </Title>
      {lede && (
        <Lede forwardedAs="p" immediate delay={260}>
          {lede}
        </Lede>
      )}
      {actions && (
        <Actions size="sm" immediate delay={340} $align={align}>
          {actions}
        </Actions>
      )}
    </Root>
  );
}

const Root = styled.header<{ $align: "start" | "center" }>`
  && {
    display: flex;
    flex-direction: column;
    align-items: ${(p) => (p.$align === "center" ? "center" : "flex-start")};
    width: min(100% - 2 * var(--gutter), var(--col-wide));
    margin: 0 auto clamp(40px, 6vw, 72px);
    padding: clamp(32px, 7vh, 80px) 0 0;
    text-align: ${(p) => (p.$align === "center" ? "center" : "left")};
  }
`;

const AnnotationRow = styled.div`
  margin-bottom: 2px;
`;

const Title = styled.div`
  max-width: 100%;

  h1 {
    margin: 0;
    font-family: var(--font-serif-display);
    font-style: italic;
    font-variation-settings: var(--fr-title);
    font-size: clamp(48px, 5vw + 24px, 96px);
    font-weight: 360;
    letter-spacing: -0.03em;
    line-height: 0.95;
    /* house case (spec §3.3); the accessible name keeps the original */
    text-transform: lowercase;
    color: var(--ink);
    text-wrap: balance;
    overflow-wrap: anywhere;
  }
`;

const Lede = styled(FadeUp)`
  max-width: 52ch;
  margin: 20px 0 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-size: clamp(20px, 0.9vw + 16px, 28px);
  font-weight: 360;
  letter-spacing: -0.005em;
  line-height: 1.38;
  color: var(--ink-muted);
`;

const Actions = styled(FadeUp)<{ $align: "start" | "center" }>`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 10px;
  margin-top: 28px;

  ${(p) =>
    p.$align === "center" &&
    css`
      justify-content: center;
    `}
`;
