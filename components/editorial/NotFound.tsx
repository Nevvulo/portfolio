"use client";

import styled from "styled-components";
import { Annotation } from "@/components/decor/Annotation";
import { FadeUp } from "@/components/motion/FadeUp";
import { RiseWords } from "@/components/motion/RiseWords";
import { SimpleNavbar } from "@/components/navbar/simple";
import { Button } from "@/components/ui/Button";
import { ROUTES } from "@/constants/routes";
import { useVeil } from "@/lib/veil-store";

/**
 * The 404 body (spec §10.2 "404" row) rendered by the App Router's
 * `app/not-found.tsx`: centred Sixtyfour numerals in the wordmark gradient,
 * a margin note, the H1, a lede and one primary action. The caller owns the
 * document title. The entrance follows on-page order: the note sits above
 * the numerals in both layouts, so it leads.
 */
export function NotFound() {
  useVeil({ intensity: 1, dimTo: 1, motion: "live", warm: 0.3, heroBoost: false });

  return (
    <Page>
      <SimpleNavbar />

      <Main>
        <NumeralsWrap>
          <Numerals immediate delay={60}>
            404
          </Numerals>
          <NoteSlot>
            <Annotation immediate arrow="down-left" rotate={-6}>
              oh no
            </Annotation>
          </NoteSlot>
        </NumeralsWrap>

        <Title>
          <RiseWords as="h1" text="this page wandered off" immediate delay={160} />
        </Title>

        <Lede immediate delay={340}>
          We couldn&apos;t find what you were looking for.
        </Lede>

        <Actions size="sm" immediate delay={420}>
          <Button href={ROUTES.ROOT}>take me home</Button>
        </Actions>
      </Main>
    </Page>
  );
}

const Page = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  min-height: 100svh;
  width: 100%;
`;

const Main = styled.main`
  flex: 1;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
  padding: 24px 0 clamp(72px, 12vh, 140px);
  text-align: center;
`;

const NumeralsWrap = styled.div`
  position: relative;
  display: inline-flex;
  flex-direction: column;
  align-items: center;

  @media (min-width: 600px) {
    display: block;
  }
`;

/* Sixtyfour numerals in the wordmark gradient (spec §2.5, §10.2) */
const Numerals = styled(FadeUp)`
  margin: 0;
  font-family: var(--font-display);
  font-weight: 400;
  /* frozen axes: brand marks never glitch */
  font-variation-settings:
    "BLED" 0,
    "SCAN" 0;
  font-size: clamp(64px, 14vw, 160px);
  letter-spacing: -0.03em;
  line-height: 1;
  background: var(--grad-wordmark);
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
  color: transparent;

  @media (forced-colors: active) {
    background: none;
    -webkit-text-fill-color: currentColor;
    color: CanvasText;
  }
`;

/* a margin note hanging off the numerals' top-right; inline above them on phones */
const NoteSlot = styled.div`
  order: -1;
  margin-bottom: 8px;

  @media (min-width: 600px) {
    position: absolute;
    left: calc(100% - 0.2em);
    bottom: calc(100% - 0.35em);
    margin: 0;
    white-space: nowrap;
    text-align: left;
  }
`;

const Title = styled.div`
  margin-top: clamp(20px, 3vh, 32px);

  h1 {
    max-width: 14ch;
    margin: 0 auto;
    font-family: var(--font-serif-display);
    font-variation-settings: var(--fr-display);
    font-size: clamp(60px, 7vw + 28px, 148px);
    font-weight: 360;
    letter-spacing: -0.035em;
    line-height: 0.92;
    color: var(--ink);
    text-wrap: balance;
  }
`;

const Lede = styled(FadeUp)`
  max-width: 52ch;
  margin: 24px 0 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-size: clamp(20px, 0.9vw + 16px, 28px);
  font-weight: 360;
  letter-spacing: -0.005em;
  line-height: 1.38;
  color: var(--ink-muted);
  text-wrap: balance;
`;

const Actions = styled(FadeUp)`
  display: flex;
  justify-content: center;
  margin-top: 32px;
`;
