"use client";

import { AnimatePresence, m } from "framer-motion";
import { CalendarDays, Check, PenLine } from "lucide-react";
import { type RefObject, useCallback, useEffect, useId, useRef, useState } from "react";
import styled, { createGlobalStyle, css } from "styled-components";
import { Annotation } from "@/components/decor/Annotation";
import { Sparkle } from "@/components/decor/Sparkle";
import { CalEmbed } from "@/components/home/consultancy/CalEmbed";
import { ClientCards } from "@/components/home/consultancy/ClientCards";
import { PromptBox } from "@/components/home/consultancy/PromptBox";
import { Questions } from "@/components/home/consultancy/Questions";
import { ConsultancyForm, type ConsultancyFormSent } from "@/components/home/consultancy-form";
import { FadeUp } from "@/components/motion/FadeUp";
import { RiseWords } from "@/components/motion/RiseWords";
import { Button } from "@/components/ui/Button";
import { TextLink } from "@/components/ui/TextLink";
import { CONSULTANCY, type ConsultancyPath } from "@/constants/consultancy";
import { EASE_ARRAY } from "@/constants/motion";
import Socials from "@/constants/socials";
import { scrollBehavior } from "@/lib/motion";
import { WideColumn } from "./layout";

/** The stage owns the page while its top sits above this fraction of the viewport… */
const FOCUS_TOP = 0.3;
/** …and its bottom is still below this one */
const FOCUS_BOTTOM = 0.72;

/** A scroll that comes to rest with the stage's top this close to the top of
 *  the viewport (a fraction of its height, either side) is eased the rest of
 *  the way. Small on purpose: it only finishes a scroll that was already
 *  heading there, and never pulls the page from a distance. */
const SETTLE_RANGE = 0.12;
/** …unless it is already within this many px (nothing to do) */
const SETTLE_SLOP_PX = 2;
/** px per ms the settle averages; the duration scales with the distance */
const SETTLE_MS = { min: 280, max: 620, perPx: 4.2 };
/** How long the page must sit still before the settle starts (no scrollend) */
const SETTLE_IDLE_MS = 140;

const easeInOutSine = (t: number) => -(Math.cos(Math.PI * t) - 1) / 2;

/**
 * Sets `data-home-stage="consultancy"` on <html> while the section fills the
 * viewport: the nav slides away and neighbouring sections fade out (see
 * StageFocusStyles + SiteNav).
 *
 * Also the "slight scroll-jack": when a scroll comes to rest with the stage
 * almost at the top, the page eases the last stretch so the stage sits flush.
 * This is a hand-rolled settle rather than CSS scroll-snap, whose proximity
 * threshold grabs from too far away and lands too hard. It waits for the
 * scroll to finish, moves a short distance on a soft curve, and lets go the
 * instant the visitor scrolls, touches or presses a key. Mouse and trackpad
 * only, and never under reduced motion.
 */
function useStageFocus(ref: RefObject<HTMLElement | null>) {
  const [focused, setFocused] = useState(false);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    const root = document.documentElement;

    let frame = 0;
    let current = false;
    const measure = () => {
      frame = 0;
      const rect = el.getBoundingClientRect();
      const vh = window.innerHeight;
      const next = rect.top <= vh * FOCUS_TOP && rect.bottom >= vh * FOCUS_BOTTOM;
      if (next === current) return;
      current = next;
      setFocused(next);
      if (next) root.dataset.homeStage = "consultancy";
      else delete root.dataset.homeStage;
    };

    // ---- The settle ------------------------------------------------------
    const settles =
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches &&
      window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    let settleFrame = 0;
    let idleTimer = 0;
    const cancelSettle = () => {
      cancelAnimationFrame(settleFrame);
      settleFrame = 0;
    };
    const settle = () => {
      if (settleFrame) return;
      const offset = el.getBoundingClientRect().top;
      const distance = Math.abs(offset);
      if (distance <= SETTLE_SLOP_PX || distance > window.innerHeight * SETTLE_RANGE) return;
      const from = window.scrollY;
      const duration = Math.min(SETTLE_MS.max, Math.max(SETTLE_MS.min, distance * SETTLE_MS.perPx));
      const start = performance.now();
      const step = (now: number) => {
        const t = Math.min(1, (now - start) / duration);
        window.scrollTo({ top: from + offset * easeInOutSine(t), behavior: "instant" });
        settleFrame = t < 1 ? requestAnimationFrame(step) : 0;
      };
      settleFrame = requestAnimationFrame(step);
    };

    const onScroll = () => {
      if (!frame) frame = requestAnimationFrame(measure);
      if (!settles || settleFrame) return;
      // "scrollend" isn't everywhere yet: settle once the page has sat still
      window.clearTimeout(idleTimer);
      idleTimer = window.setTimeout(settle, SETTLE_IDLE_MS);
    };
    // Any input hands the scroll straight back
    const onInput = () => {
      window.clearTimeout(idleTimer);
      cancelSettle();
    };

    measure();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onScroll);
    window.addEventListener("wheel", onInput, { passive: true });
    window.addEventListener("touchstart", onInput, { passive: true });
    window.addEventListener("pointerdown", onInput, { passive: true });
    window.addEventListener("keydown", onInput);
    return () => {
      cancelAnimationFrame(frame);
      cancelSettle();
      window.clearTimeout(idleTimer);
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onScroll);
      window.removeEventListener("wheel", onInput);
      window.removeEventListener("touchstart", onInput);
      window.removeEventListener("pointerdown", onInput);
      window.removeEventListener("keydown", onInput);
      delete root.dataset.homeStage;
    };
  }, [ref]);

  return focused;
}

/**
 * Consultancy: a scroll story, one beat to a screenful (copy lives in
 * constants/consultancy.ts). The headline's set-up rises word by word on the
 * left and its payoff answers lower down on the right; a little chat box
 * types a cheeky prompt; the questions a prototype can't answer fade in; the
 * turn ("that's where I can help") lands big; the companies Blake has shipped
 * for back it up; and the close leads into a two-path picker: book a call
 * (Cal.com) or send details (the enquiry form). Either path offers the other
 * once it's done.
 */
export function Consultancy() {
  const stageRef = useRef<HTMLElement>(null);
  const closeRef = useRef<HTMLDivElement>(null);
  const focused = useStageFocus(stageRef);
  const tabsId = useId();

  const [path, setPath] = useState<ConsultancyPath | null>(null);
  const [visited, setVisited] = useState<Record<ConsultancyPath, boolean>>({
    book: false,
    form: false,
  });
  const [booked, setBooked] = useState(false);
  const [sent, setSent] = useState<ConsultancyFormSent | null>(null);

  const choose = useCallback((next: ConsultancyPath) => {
    setPath(next);
    setVisited((v) => ({ ...v, [next]: true }));
    // Bring the close to the top so the calendar or form has the screen
    closeRef.current?.scrollIntoView({ behavior: scrollBehavior(), block: "start" });
  }, []);

  const handleScheduled = useCallback(() => setBooked(true), []);
  const handleSent = useCallback((details: ConsultancyFormSent) => setSent(details), []);

  const chosen = path !== null;
  const { headline, paths, story } = CONSULTANCY;

  return (
    // biome-ignore lint/correctness/useUniqueElementIds: the /#consultancy anchor target (availability badge, inquiry emails); the section renders once
    <Stage
      ref={stageRef}
      id="consultancy"
      data-consultancy=""
      data-focused={focused ? "" : undefined}
      aria-label={`${headline.lead} ${headline.payoff}`}
    >
      <StageFocusStyles />
      <Glow aria-hidden="true" />

      <WideColumn>
        <Story>
          {/* The set-up, left; its payoff answers a short scroll later, right */}
          <Opening>
            <NoteRow>
              <Annotation rotate={-2}>{CONSULTANCY.annotation}</Annotation>
            </NoteRow>
            <Lead forwardedAs="h2" text={headline.lead} />
            <PayoffRow>
              <FadeUp variant="bloom">
                <Payoff>{headline.payoff}</Payoff>
              </FadeUp>
            </PayoffRow>
          </Opening>

          {/* How easy the first half has become */}
          <Beat $split>
            <FadeUp variant="bloom">
              <Line>{story.quick}</Line>
            </FadeUp>
            <FadeUp variant="lift" delay={140} blur={false}>
              <PromptBox prompt={story.prompt} />
            </FadeUp>
          </Beat>

          {/* …and what it leaves unanswered */}
          <Questions questions={story.questions} />

          {/* The turn, then the proof */}
          <Turn>
            <FadeUp variant="bloom">
              <TurnLine>{story.turn}</TurnLine>
            </FadeUp>
            <FadeUp delay={160}>
              <ClientsSlot>
                <ClientCards />
              </ClientsSlot>
            </FadeUp>
            <FadeUp delay={240}>
              <Proof>{story.proof}</Proof>
            </FadeUp>
          </Turn>
        </Story>

        <Close ref={closeRef} $chosen={chosen}>
          <FadeUp variant="bloom">
            <CloseLine $chosen={chosen}>
              {story.cta.lead} <CloseAccent>{story.cta.payoff}</CloseAccent>
            </CloseLine>
          </FadeUp>

          <AnimatePresence mode="wait" initial={false}>
            {!chosen ? (
              <m.div
                key="picker"
                exit={{ opacity: 0, y: -12, scale: 0.98 }}
                transition={{ duration: 0.28, ease: EASE_ARRAY.exit }}
              >
                <FadeUp variant="lift" delay={220}>
                  {/* biome-ignore lint/a11y/useSemanticElements: a <fieldset> brings UA border/padding/min-inline-size that would break the two-card grid */}
                  <Picker role="group" aria-label="How would you like to get started?">
                    <PathCard type="button" $primary onClick={() => choose("book")}>
                      <PathIcon $primary>
                        <CalendarDays size={22} strokeWidth={1.8} />
                      </PathIcon>
                      <PathTitle>{paths.book.title}</PathTitle>
                      <PathSubtitle>{paths.book.subtitle}</PathSubtitle>
                      <PathMeta>{paths.book.meta}</PathMeta>
                      <PathArrow aria-hidden="true">→</PathArrow>
                    </PathCard>
                    <PathCard type="button" onClick={() => choose("form")}>
                      <PathIcon>
                        <PenLine size={22} strokeWidth={1.8} />
                      </PathIcon>
                      <PathTitle>{paths.form.title}</PathTitle>
                      <PathSubtitle>{paths.form.subtitle}</PathSubtitle>
                      <PathMeta>{paths.form.meta}</PathMeta>
                      <PathArrow aria-hidden="true">→</PathArrow>
                    </PathCard>
                  </Picker>
                  <PickerFoot>
                    or email <TextLink href={`mailto:${Socials.Email}`}>{Socials.Email}</TextLink> ·{" "}
                    <TextLink href="/consultancy">how it works &amp; terms</TextLink>
                  </PickerFoot>
                </FadeUp>
              </m.div>
            ) : (
              <m.div
                key="panel"
                initial={{ opacity: 0, y: 24 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.6, ease: EASE_ARRAY.silk, delay: 0.1 }}
              >
                <Tabs role="tablist" aria-label="Get started">
                  {(["book", "form"] as const).map((key) => {
                    const done = key === "book" ? booked : Boolean(sent);
                    return (
                      <Tab
                        key={key}
                        type="button"
                        role="tab"
                        id={`${tabsId}-tab-${key}`}
                        aria-selected={path === key}
                        aria-controls={`${tabsId}-panel-${key}`}
                        onClick={() => choose(key)}
                      >
                        {path === key && (
                          <TabGlass
                            layoutId="consultancy-tab-glass"
                            transition={{ duration: 0.32, ease: EASE_ARRAY.glide }}
                          />
                        )}
                        <TabLabel>
                          {done ? (
                            <Check size={15} strokeWidth={2.4} aria-label="done" />
                          ) : key === "book" ? (
                            <CalendarDays size={15} strokeWidth={2} aria-hidden="true" />
                          ) : (
                            <PenLine size={15} strokeWidth={2} aria-hidden="true" />
                          )}
                          {key === "book" ? "book a call" : "send the details"}
                        </TabLabel>
                      </Tab>
                    );
                  })}
                </Tabs>

                {/* Both panels stay mounted once visited, so switching never
                    loses a half-booked slot or a half-written message */}
                {visited.book && (
                  <PanelSlot
                    id={`${tabsId}-panel-book`}
                    role="tabpanel"
                    aria-labelledby={`${tabsId}-tab-book`}
                    hidden={path !== "book"}
                  >
                    {booked ? (
                      <Done>
                        <Sparkle size={16} tone="rose" pop />
                        <DoneTitle>you're booked in!</DoneTitle>
                        <DoneNote>the invite is on its way to your inbox</DoneNote>
                        {!sent && (
                          <DoneFollow>
                            <p>Want to give me a head start? Share a few details beforehand.</p>
                            <Button variant="ghost" onClick={() => choose("form")}>
                              add details (optional)
                            </Button>
                          </DoneFollow>
                        )}
                      </Done>
                    ) : CONSULTANCY.calUrl ? (
                      <CalEmbed
                        url={CONSULTANCY.calUrl}
                        prefill={
                          sent
                            ? { name: sent.name, email: sent.email, notes: sent.description }
                            : undefined
                        }
                        onScheduled={handleScheduled}
                      />
                    ) : (
                      <Done>
                        <DoneTitle>my calendar's opening soon</DoneTitle>
                        <DoneNote>in the meantime, i'm one email away</DoneNote>
                        <DoneFollow>
                          <Button href={`mailto:${Socials.Email}?subject=Let's%20chat`}>
                            email blake
                          </Button>
                          <Button variant="ghost" onClick={() => choose("form")}>
                            or send your details
                          </Button>
                        </DoneFollow>
                      </Done>
                    )}
                  </PanelSlot>
                )}

                {visited.form && (
                  <PanelSlot
                    id={`${tabsId}-panel-form`}
                    role="tabpanel"
                    aria-labelledby={`${tabsId}-tab-form`}
                    hidden={path !== "form"}
                  >
                    {sent ? (
                      <Done>
                        <Sparkle size={16} tone="rose" pop />
                        <DoneTitle>got it, thank you!</DoneTitle>
                        <DoneNote>i'll be in touch {CONSULTANCY.replyPromise}</DoneNote>
                        {!booked && (
                          <DoneFollow>
                            <p>Rather skip the back-and-forth? Grab a time that suits you.</p>
                            <Button onClick={() => choose("book")}>book a call now</Button>
                          </DoneFollow>
                        )}
                      </Done>
                    ) : (
                      <ConsultancyForm bookedCall={booked} onSent={handleSent} />
                    )}
                  </PanelSlot>
                )}

                <PanelFoot>
                  prefer email?{" "}
                  <TextLink href={`mailto:${Socials.Email}`}>{Socials.Email}</TextLink> ·{" "}
                  <TextLink href="/consultancy">terms apply</TextLink>
                </PanelFoot>
              </m.div>
            )}
          </AnimatePresence>
        </Close>
      </WideColumn>
    </Stage>
  );
}

/* While the stage holds focus, every sibling but the hero fades out so the
   neighbouring sections never spill into the frame (the nav's exit lives in
   SiteNav). Hero excluded: it owns its own transitions and is far above. */
const StageFocusStyles = createGlobalStyle`
  @media (prefers-reduced-motion: no-preference) {
    [data-zoom-stage] > :not(:first-child):not([data-consultancy]) {
      transition: opacity 600ms var(--ease-silk);
    }

    html[data-home-stage="consultancy"] [data-zoom-stage] > :not(:first-child):not([data-consultancy]) {
      opacity: 0;
    }
  }
`;

const Stage = styled.section`
  position: relative;
  margin-top: calc(var(--section-gap) * 0.6);
  padding-block: clamp(72px, 14vh, 160px) clamp(56px, 10vh, 120px);
  scroll-margin-top: 0;
`;

/** Soft rose/lilac blooms behind the opening and the close that swell while focused */
const Glow = styled.div`
  position: absolute;
  inset: 0;
  pointer-events: none;
  overflow: hidden;

  &::before,
  &::after {
    content: "";
    position: absolute;
    left: 50%;
    width: min(1100px, 120vw);
    aspect-ratio: 1.6;
    translate: -50% -50%;
    background:
      radial-gradient(closest-side at 38% 50%, var(--glow-rose), transparent),
      radial-gradient(closest-side at 64% 46%, var(--glow-lilac), transparent);
    filter: blur(40px);
    opacity: 0.3;
    scale: 0.85;
    transition:
      opacity 1200ms var(--ease-silk),
      scale 1600ms var(--ease-silk);
  }

  &::before {
    top: min(46vh, 420px);
  }

  &::after {
    top: calc(100% - min(44vh, 400px));
  }

  [data-focused] > &::before,
  [data-focused] > &::after {
    opacity: 0.7;
    scale: 1;
  }
`;

/** The beats, a generous scroll apart: each should own the screen in turn */
const Story = styled.div`
  display: flex;
  flex-direction: column;
  gap: clamp(112px, 26vh, 280px);
`;

const displayType = css`
  margin: 0;
  font-family: var(--font-serif-display);
  font-variation-settings: var(--fr-title);
  font-weight: 340;
  letter-spacing: -0.035em;
  line-height: 0.98;
  color: var(--ink);
  text-wrap: balance;
`;

const Opening = styled.div`
  display: flex;
  flex-direction: column;
`;

const NoteRow = styled.div`
  margin-bottom: 14px;
`;

/** "AI will get you halfway there," — left, rising word by word */
const Lead = styled(RiseWords)`
  ${displayType}
  max-width: 11ch;
  font-size: clamp(52px, 8.4vw + 8px, 148px);
`;

/** The payoff sits a short scroll below, pushed right of centre */
const PayoffRow = styled.div`
  display: flex;
  justify-content: flex-end;
  margin-top: clamp(72px, 20vh, 220px);
  padding-right: clamp(0px, 3vw, 48px);
`;

/* One gradient across the whole phrase (it rises as a block: splitting it
   into words would restart the gradient on every word) */
const Payoff = styled.p`
  ${displayType}
  max-width: 10.5ch;
  font-size: clamp(56px, 9vw + 8px, 160px);
  font-style: italic;
  font-variation-settings: var(--fr-display);
  text-align: right;
  background: var(--grad-rosewater);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  /* room for the italic overhang and descenders inside the gradient clip */
  padding: 0.06em 0.1em 0.14em 0.04em;

  @media (forced-colors: active) {
    color: CanvasText;
    background: none;
  }
`;

const Beat = styled.div<{ $split?: boolean }>`
  display: grid;
  grid-template-columns: minmax(0, 1fr);
  align-items: center;
  gap: clamp(32px, 5vw, 72px);

  @media (min-width: 900px) {
    grid-template-columns: ${(p) => (p.$split ? "minmax(0, 1.1fr) minmax(0, 1fr)" : "minmax(0, 1fr)")};

    /* the prompt box hangs to the right of its line */
    & > :last-child {
      justify-self: end;
    }
  }
`;

const Line = styled.p`
  ${displayType}
  max-width: 14ch;
  font-size: clamp(34px, 3.4vw + 14px, 68px);
  line-height: 1.04;
`;

const Turn = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
`;

const TurnLine = styled.p`
  ${displayType}
  font-size: clamp(48px, 7vw + 8px, 124px);
`;

const ClientsSlot = styled.div`
  width: min(100vw - 2 * var(--gutter), 560px);
  margin-top: clamp(40px, 8vh, 80px);
`;

const Proof = styled.p`
  margin: clamp(24px, 4vh, 40px) auto 0;
  max-width: 44ch;
  font-family: var(--font-serif-display);
  font-variation-settings: var(--fr-text);
  font-size: clamp(18px, 0.7vw + 15px, 24px);
  line-height: 1.5;
  color: var(--ink-muted);
  text-wrap: balance;
`;

/** The close: the question, then the two ways in */
const Close = styled.div<{ $chosen: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: ${(p) => (p.$chosen ? "28px" : "44px")};
  margin-top: clamp(112px, 26vh, 280px);
  padding-top: clamp(24px, 6vh, 64px);
  text-align: center;
  /* lands clear of the nav when a path is chosen */
  scroll-margin-top: 72px;
  transition: gap 500ms var(--ease-silk);

  > div:last-child {
    width: 100%;
    max-width: ${(p) => (p.$chosen ? "1000px" : "880px")};
  }
`;

const CloseLine = styled.h3<{ $chosen: boolean }>`
  ${displayType}
  max-width: 18ch;
  font-size: ${(p) =>
    p.$chosen ? "clamp(28px, 2.2vw + 14px, 46px)" : "clamp(38px, 4vw + 12px, 84px)"};
  transition: font-size 600ms var(--ease-silk);
`;

const CloseAccent = styled.span`
  font-style: italic;
  font-variation-settings: var(--fr-display);
  background: var(--grad-rosewater);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
  padding-right: 0.08em;
  white-space: nowrap;

  @media (forced-colors: active) {
    color: CanvasText;
    background: none;
  }
`;

const Picker = styled.div`
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 18px;

  @media (max-width: 700px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const PathCard = styled.button<{ $primary?: boolean }>`
  position: relative;
  display: grid;
  grid-template-columns: auto 1fr auto;
  grid-template-areas:
    "icon title arrow"
    "icon subtitle arrow"
    "icon meta arrow";
  align-items: center;
  column-gap: 18px;
  row-gap: 2px;
  width: 100%;
  padding: 26px 26px 24px;
  text-align: left;
  color: var(--ink);
  font: inherit;
  cursor: pointer;
  border-radius: var(--r-xl);
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
  transition:
    transform var(--dur-hover) var(--ease-silk),
    box-shadow var(--dur-hover) var(--ease-silk),
    border-color var(--dur-hover) var(--ease-silk);

  ${(p) =>
    p.$primary &&
    css`
      border-color: color-mix(in srgb, var(--rose) 45%, transparent);
      box-shadow:
        var(--surface-shadow),
        0 18px 48px -22px var(--glow-rose);
    `}

  @media (hover: hover) {
    &:hover {
      transform: translateY(-3px);
      border-color: color-mix(in srgb, var(--rose) 70%, transparent);
      box-shadow:
        var(--surface-shadow),
        0 24px 60px -24px var(--glow-rose);
    }

    &:hover > span:last-child {
      translate: 4px 0;
      color: var(--rose);
    }
  }

  &:active {
    transform: scale(0.985);
    transition-duration: var(--dur-press);
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 3px;
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    &:hover,
    &:active {
      transform: none;
    }
  }
`;

const PathIcon = styled.span<{ $primary?: boolean }>`
  grid-area: icon;
  display: grid;
  place-items: center;
  width: 52px;
  height: 52px;
  border-radius: 50%;
  color: ${(p) => (p.$primary ? "var(--on-candy, #2a0f24)" : "var(--rose)")};
  background: ${(p) =>
    p.$primary ? "var(--grad-candy)" : "color-mix(in srgb, var(--rose) 12%, transparent)"};
  box-shadow: ${(p) => (p.$primary ? "var(--candy-bevel, none)" : "none")};
`;

const PathTitle = styled.span`
  grid-area: title;
  font-family: var(--font-serif-display);
  font-variation-settings: var(--fr-sub);
  font-size: 23px;
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.15;
`;

const PathSubtitle = styled.span`
  grid-area: subtitle;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.4;
  color: var(--ink-muted);
`;

const PathMeta = styled.span`
  grid-area: meta;
  margin-top: 6px;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 14px;
  color: var(--rose);
`;

const PathArrow = styled.span`
  grid-area: arrow;
  font-size: 20px;
  color: var(--ink-faint);
  transition:
    translate var(--dur-hover) var(--ease-silk),
    color var(--dur-hover) var(--ease-silk);
`;

const footType = css`
  margin: 18px 0 0;
  font-family: var(--font-sans);
  font-size: 13.5px;
  line-height: 1.5;
  color: var(--ink-faint);

  a {
    color: var(--ink-muted);
  }
`;

const PickerFoot = styled.p`
  ${footType}
`;

const PanelFoot = styled.p`
  ${footType}
  text-align: center;
`;

const Tabs = styled.div`
  display: inline-flex;
  gap: 4px;
  margin: 0 auto 22px;
  padding: 4px;
  border-radius: var(--r-pill);
  background: var(--ghost-fill);
  box-shadow: var(--ghost-shadow);
  border: 1px solid var(--hairline);
`;

const Tab = styled.button`
  position: relative;
  height: 40px;
  padding: 0 18px;
  border: 0;
  border-radius: var(--r-pill);
  background: transparent;
  font: inherit;
  cursor: pointer;
  color: var(--ink-muted);
  transition: color var(--dur-micro) var(--ease-silk);

  &[aria-selected="true"] {
    color: var(--ink);
  }

  @media (hover: hover) {
    &:hover {
      color: var(--ink);
    }
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }

  @media (max-width: 420px) {
    padding: 0 12px;
  }
`;

const TabGlass = styled(m.span)`
  position: absolute;
  inset: 0;
  border-radius: inherit;
  background: color-mix(in srgb, var(--rose-fill) 16%, transparent);
  border: 1px solid color-mix(in srgb, var(--rose) 55%, transparent);
`;

const TabLabel = styled.span`
  position: relative;
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-sans);
  font-size: 14.5px;
  font-weight: 500;
  white-space: nowrap;
`;

const PanelSlot = styled.div`
  text-align: left;

  &[hidden] {
    display: none;
  }
`;

const Done = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: clamp(36px, 6vw, 64px) clamp(24px, 4vw, 40px);
  border-radius: var(--r-xl);
  text-align: center;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  box-shadow: var(--surface-shadow);
`;

const DoneTitle = styled.h3`
  margin: 4px 0 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-title);
  font-size: clamp(28px, 2vw + 18px, 38px);
  font-weight: 380;
  letter-spacing: -0.02em;
  line-height: 1.1;
  color: var(--ink);
`;

const DoneNote = styled.p`
  margin: 0;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 17px;
  font-weight: 450;
  line-height: 1.3;
  color: var(--rose);
  rotate: -2deg;
`;

const DoneFollow = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  align-items: center;
  gap: 12px;
  margin-top: 22px;
  padding-top: 22px;
  border-top: 1px solid var(--hairline);
  width: min(100%, 520px);

  p {
    flex-basis: 100%;
    margin: 0 0 4px;
    font-family: var(--font-sans);
    font-size: 15px;
    line-height: 1.5;
    color: var(--ink-muted);
  }
`;
