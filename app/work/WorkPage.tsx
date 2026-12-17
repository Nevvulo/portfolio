"use client";

import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import dynamic from "next/dynamic";
import { useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { NevuloLockup } from "@/components/brand/NevuloLockup";
import { FadeUp } from "@/components/motion/FadeUp";
import { RiseWords } from "@/components/motion/RiseWords";
import { DUR, EASE_ARRAY } from "@/constants/motion";
import { useVeil } from "@/lib/veil-store";
import type { Project, Role, Software, Technology } from "@/src/db/types";
import { ProjectExpanded } from "../../components/project/ProjectExpanded";
import { SoftwareGallery } from "../../components/project/software-gallery";

type WorkView = "professional" | "personal";

const VIEWS: readonly { key: WorkView; label: string }[] = [
  { key: "professional", label: "professional" },
  { key: "personal", label: "personal" },
];

/** The candy segment glides between the two views (spec §10.3) */
const TOGGLE_SPRING = { type: "spring", stiffness: 260, damping: 30 } as const;
const PANEL_ENTER = { duration: DUR.micro / 1000, ease: EASE_ARRAY.silk };
const PANEL_EXIT = { duration: DUR.exit / 1000, ease: EASE_ARRAY.exit };

/**
 * /work's own "still lava" (spec §10.3). The site-wide veil is paused here
 * (intensity 0), and this page stays dark in both colour modes.
 */
const STILL_LAVA =
  "radial-gradient(70% 60% at 30% 30%, #2a1233 0%, transparent 70%), radial-gradient(60% 50% at 80% 75%, #241540 0%, transparent 70%), #140b17";

function useViewport() {
  const [viewport, setViewport] = useState({
    isMobile: false,
    isLandscape: false,
    width: 0,
    height: 0,
  });

  useEffect(() => {
    const update = () => {
      const width = window.innerWidth;
      const height = window.innerHeight;
      setViewport({
        isMobile: width < 768,
        isLandscape: width > height,
        width,
        height,
      });
    };
    update();
    window.addEventListener("resize", update);
    window.addEventListener("orientationchange", update);
    return () => {
      window.removeEventListener("resize", update);
      window.removeEventListener("orientationchange", update);
    };
  }, []);

  return viewport;
}

const TimelineScene = dynamic(
  () => import("../../components/project/timeline/TimelineScene").then((mod) => mod.TimelineScene),
  { ssr: false },
);

interface WorkPageProps {
  projects: Project[];
  timelineYears: number[];
  technologies: Technology[];
  roles: Role[];
  software: Software[];
}

export default function WorkPage({
  projects,
  timelineYears,
  technologies,
  roles,
  software,
}: WorkPageProps) {
  // The timeline paints its own background, so the global lava veil pauses here
  useVeil({ intensity: 0 });
  const reduceMotion = useReducedMotion();
  const searchParams = useSearchParams();
  const viewport = useViewport();
  const [scrollProgress, setScrollProgress] = useState(0);
  const [targetProgress, setTargetProgress] = useState(0);
  const [isLoaded, setIsLoaded] = useState(false);
  const [expandedProject, setExpandedProject] = useState<Project | null>(null);
  const [hasHandledExpand, setHasHandledExpand] = useState(false);
  const [view, setView] = useState<WorkView>("professional");
  const scrollProgressRef = useRef(0);
  const touchLastYRef = useRef<number | null>(null);
  const expandedProjectRef = useRef<Project | null>(null);
  expandedProjectRef.current = expandedProject;
  // Read live view state inside the window scroll listeners so the timeline
  // stops hijacking the wheel/touch while the Projects panel scrolls normally.
  const viewRef = useRef<WorkView>("professional");
  viewRef.current = view;
  const sceneLayerRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);

  const projectsList = projects;
  const yearsList = timelineYears;

  const techMap = useMemo(() => new Map(technologies.map((t) => [t.key, t])), [technologies]);
  const roleMap = useMemo(() => new Map(roles.map((r) => [r.key, r])), [roles]);

  const currentYearIndex = Math.min(
    Math.floor(scrollProgress * Math.max(1, yearsList.length - 1)),
    Math.max(0, yearsList.length - 1),
  );
  const currentYear = yearsList[currentYearIndex] || new Date().getFullYear();
  const showScrollHint = scrollProgress < 0.1 && !expandedProject;

  // Smooth lerp animation for scroll — stops once converged instead of running every frame
  useEffect(() => {
    let raf: number;
    const animate = () => {
      const prev = scrollProgressRef.current;
      const diff = targetProgress - prev;
      // under reduced motion the timeline jumps straight to where it was sent
      const next = reduceMotion || Math.abs(diff) < 0.0001 ? targetProgress : prev + diff * 0.12;
      scrollProgressRef.current = next;
      setScrollProgress(next);
      if (next !== targetProgress) {
        raf = requestAnimationFrame(animate);
      }
    };

    raf = requestAnimationFrame(animate);
    return () => cancelAnimationFrame(raf);
  }, [targetProgress, reduceMotion]);

  // Attach input listeners once; read live state through refs so they never re-bind mid-scroll
  useEffect(() => {
    setIsLoaded(true);

    const handleWheel = (e: WheelEvent) => {
      if (expandedProjectRef.current || viewRef.current === "personal") return;
      e.preventDefault();
      setTargetProgress((prev) => Math.max(0, Math.min(1, prev + e.deltaY * 0.0008)));
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (expandedProjectRef.current || viewRef.current === "personal") return;
      const touch = e.touches[0];
      touchLastYRef.current = touch ? touch.clientY : null;
    };

    const handleTouchMove = (e: TouchEvent) => {
      if (
        expandedProjectRef.current ||
        viewRef.current === "personal" ||
        touchLastYRef.current === null
      )
        return;
      e.preventDefault();
      const touch = e.touches[0];
      if (!touch) return;
      const deltaY = touchLastYRef.current - touch.clientY;
      touchLastYRef.current = touch.clientY;
      const sensitivity = 0.002 * (800 / window.innerHeight);
      setTargetProgress((prev) => Math.max(0, Math.min(1, prev + deltaY * sensitivity)));
    };

    const handleTouchEnd = () => {
      touchLastYRef.current = null;
    };

    window.addEventListener("wheel", handleWheel, { passive: false });
    window.addEventListener("touchstart", handleTouchStart, { passive: true });
    window.addEventListener("touchmove", handleTouchMove, { passive: false });
    window.addEventListener("touchend", handleTouchEnd, { passive: true });
    return () => {
      window.removeEventListener("wheel", handleWheel);
      window.removeEventListener("touchstart", handleTouchStart);
      window.removeEventListener("touchmove", handleTouchMove);
      window.removeEventListener("touchend", handleTouchEnd);
    };
  }, []);

  // The Projects panel covers the timeline and its overlay: take both out of
  // the tab order and the accessibility tree while it is open
  useEffect(() => {
    const covered = view === "personal";
    if (sceneLayerRef.current) sceneLayerRef.current.inert = covered;
    if (overlayRef.current) overlayRef.current.inert = covered;
  }, [view]);

  const handleProjectClick = useCallback((project: Project) => {
    setExpandedProject(project);
    window.history.pushState({}, "", `/work?expand=${project.slug}`);
  }, []);

  const handleClose = useCallback(() => {
    setExpandedProject(null);
    window.history.pushState({}, "", "/work");
  }, []);

  // Handle browser back button
  useEffect(() => {
    const handlePopState = () => {
      const slug = new URLSearchParams(window.location.search).get("expand");
      const project = slug ? (projectsList.find((p) => p.slug === slug) ?? null) : null;
      setExpandedProject(project);
    };

    window.addEventListener("popstate", handlePopState);
    return () => window.removeEventListener("popstate", handlePopState);
  }, [projectsList]);

  // Handle escape key to close
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && expandedProject) {
        handleClose();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [expandedProject, handleClose]);

  // Handle ?expand=slug query parameter
  useEffect(() => {
    if (hasHandledExpand || projectsList.length === 0 || yearsList.length === 0) return;

    const expandSlug = searchParams?.get("expand");
    if (expandSlug) {
      const project = projectsList.find((p) => p.slug === expandSlug);
      if (project) {
        setExpandedProject(project);

        const timeline = project.timeline as { startYear: number };
        const projectYear = timeline.startYear;
        const yearIndex = yearsList.indexOf(projectYear);
        if (yearIndex !== -1) {
          const progress = yearIndex / Math.max(1, yearsList.length - 1);
          setTargetProgress(progress);
          setScrollProgress(progress);
          scrollProgressRef.current = progress;
        }
      }
      setHasHandledExpand(true);
    }
  }, [searchParams, projectsList, yearsList, hasHandledExpand]);

  return (
    <PageContainer data-theme="dark">
      {/* 3D Canvas Background (the canvas itself is fixed; this layer only scopes `inert`) */}
      <div ref={sceneLayerRef}>
        {isLoaded && projectsList.length > 0 && (
          <TimelineScene
            projects={projectsList}
            timelineYears={yearsList}
            scrollProgress={scrollProgress}
            onProjectClick={handleProjectClick}
            onScrollChange={setTargetProgress}
            isMobile={viewport.isMobile}
            isLandscape={viewport.isLandscape}
          />
        )}
      </div>

      {/* Loading state */}
      {projectsList.length === 0 && (
        <LoadingContainer>
          <LoadingText forwardedAs="p" size="sm" immediate delay={420}>
            Loading projects...
          </LoadingText>
        </LoadingContainer>
      )}

      {/* Overlay header: lockup home + page title, above both views (entrance per spec §5.4) */}
      <Header>
        <HeaderRow>
          <HeaderLockup size="sm" immediate>
            <NevuloLockup size={16} href="/" />
            <HeaderRule aria-hidden="true" />
          </HeaderLockup>
          <Title>
            <RiseWords as="h1" text="work" immediate delay={80} />
          </Title>
        </HeaderRow>
      </Header>

      {/* Floating view switcher — stays above the Projects panel. Its glass has
          its own backdrop-filter, so the reveal skips blur */}
      <ViewToggleBar size="sm" immediate delay={160} blur={false}>
        {VIEWS.map((option) => {
          const active = view === option.key;
          return (
            <ToggleButton
              key={option.key}
              type="button"
              aria-pressed={active}
              $active={active}
              onClick={() => setView(option.key)}
            >
              {active && (
                <TogglePill
                  layoutId="work-view-pill"
                  transition={reduceMotion ? { duration: 0 } : TOGGLE_SPRING}
                  // set via style so framer can correct the radius while the pill scales
                  style={{ borderRadius: 999 }}
                />
              )}
              <ToggleLabel>{option.label}</ToggleLabel>
            </ToggleButton>
          );
        })}
      </ViewToggleBar>

      {/* Projects view — scrollable software/games gallery overlaid on the timeline */}
      <AnimatePresence>
        {view === "personal" && (
          <ProjectsPanel
            key="projects-panel"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: PANEL_ENTER }}
            exit={{ opacity: 0, transition: PANEL_EXIT }}
          >
            <ProjectsPanelInner>
              <ProjectsPanelHeader>
                <ProjectsPanelTitle forwardedAs="h2" size="sm" immediate>
                  software &amp; games
                </ProjectsPanelTitle>
                <ProjectsPanelDesc forwardedAs="p" size="sm" immediate delay={70}>
                  Games, bots, apps and open-source tools I build outside of work.
                </ProjectsPanelDesc>
              </ProjectsPanelHeader>
              <SoftwareGallery software={software} immediate revealDelay={140} />
            </ProjectsPanelInner>
          </ProjectsPanel>
        )}
      </AnimatePresence>

      {/* Overlay UI */}
      <OverlayUI ref={overlayRef} style={{ opacity: view === "personal" ? 0 : 1 }}>
        {yearsList.length > 0 && (
          <ProgressContainer size="sm" immediate delay={260}>
            <ProgressTrack>
              <ProgressFill
                // the wheel's rubber band can overshoot 0..1 briefly
                style={
                  { "--progress": Math.max(0, Math.min(1, scrollProgress)) } as React.CSSProperties
                }
              />
            </ProgressTrack>
            <ProgressYears>
              {yearsList
                .filter((_, i) => i % 2 === 0)
                .map((year) => (
                  <ProgressYear
                    key={year}
                    $active={year === currentYear}
                    onClick={() => {
                      const index = yearsList.indexOf(year);
                      setTargetProgress(index / (yearsList.length - 1));
                    }}
                  >
                    {year}
                  </ProgressYear>
                ))}
            </ProgressYears>
          </ProgressContainer>
        )}

        {/* Stays mounted and fades, rather than popping in and out at 10% */}
        <ScrollHint size="sm" immediate delay={420} $isMobile={viewport.isMobile}>
          <ScrollHintInner $visible={showScrollHint} aria-hidden={!showScrollHint}>
            <ScrollIcon aria-hidden="true">↓</ScrollIcon>
            <span>
              {viewport.isMobile ? "swipe through the years" : "scroll through the years"}
            </span>
          </ScrollHintInner>
        </ScrollHint>
      </OverlayUI>

      {/* Expanded Project Overlay */}
      <AnimatePresence>
        {expandedProject && (
          <ProjectExpanded
            project={expandedProject}
            onClose={handleClose}
            technologies={techMap}
            roles={roleMap}
          />
        )}
      </AnimatePresence>
    </PageContainer>
  );
}

const PageContainer = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100vw;
  height: 100vh;
  overflow: hidden;
  /* data-theme="dark" re-scopes the tokens; the text colour is declared again
     because body's computed ink would otherwise be inherited in light mode */
  color: var(--ink);
  background: ${STILL_LAVA};
`;

const LoadingContainer = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
`;

const LoadingText = styled(FadeUp)`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 15px;
  color: var(--ink-faint);
`;

const OverlayUI = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 10;
  transition: opacity var(--dur-micro) var(--ease-silk);

  & > * {
    pointer-events: auto;
  }
`;

/** Below this width the view toggle drops under the header row */
const NARROW = "(max-width: 660px)";

const Header = styled.header`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 30;
  padding: calc(20px + env(safe-area-inset-top, 0px)) var(--gutter) 32px;
  background: linear-gradient(180deg, rgba(20, 11, 23, 0.95) 0%, transparent 100%);
  /* Let clicks pass through the gradient strip to cards beneath; only the row is interactive */
  pointer-events: none;

  @media ${NARROW} {
    padding-top: calc(12px + env(safe-area-inset-top, 0px));
    /* the strip also sits behind the toggle, which drops below the row here */
    padding-bottom: 68px;
  }
`;

const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  gap: 14px;
  width: fit-content;
  height: 44px;
  pointer-events: auto;

  @media ${NARROW} {
    gap: 12px;
    height: 40px;
  }
`;

/* The lockup and its slash enter together, first (spec §5.4, t = 0) */
const HeaderLockup = styled(FadeUp)`
  display: flex;
  align-items: center;
  gap: 14px;

  @media ${NARROW} {
    gap: 12px;
  }
`;

/** A hairline slash between the lockup and the page name: "nevulo / work" */
const HeaderRule = styled.span`
  width: 1px;
  height: 18px;
  background: var(--hairline-strong);
  transform: rotate(18deg);
`;

/* The H1 itself is RiseWords' element, so its styles hang off this wrapper */
const Title = styled.div`
  h1 {
    margin: 0;
    font-family: var(--font-serif-display);
    font-style: italic;
    font-variation-settings: var(--fr-sub);
    font-size: 22px;
    font-weight: 440;
    letter-spacing: -0.01em;
    line-height: 1;
    text-transform: lowercase;
    color: var(--ink);
  }
`;

/*
 * Segmented control. The track is the glass pill recipe (spec §7.3) over the
 * spec's plum fill, which keeps the labels legible when a bright brand card
 * passes behind it. The reveal animates `translate`, so it composes with the
 * centring transform.
 */
const ViewToggleBar = styled(FadeUp)`
  position: fixed;
  top: calc(20px + env(safe-area-inset-top, 0px));
  left: 50%;
  transform: translateX(-50%);
  z-index: 40;
  display: inline-flex;
  gap: 2px;
  padding: 4px;
  border-radius: var(--r-pill);
  background: rgba(29, 17, 33, 0.7);
  border: 1px solid var(--glass-border);
  box-shadow:
    var(--glass-inset),
    0 8px 24px -14px var(--glow-rose);
  backdrop-filter: blur(16px) saturate(1.4);
  -webkit-backdrop-filter: blur(16px) saturate(1.4);

  @media ${NARROW} {
    top: calc(60px + env(safe-area-inset-top, 0px));
  }
`;

const ToggleButton = styled.button<{ $active?: boolean }>`
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 34px;
  padding: 0 18px;
  border: 0;
  border-radius: var(--r-pill);
  background: transparent;
  cursor: pointer;
  font-family: var(--font-sans);
  font-size: 14px;
  font-weight: 600;
  letter-spacing: -0.005em;
  line-height: 1;
  text-transform: lowercase;
  color: ${(p) => (p.$active ? "var(--on-candy)" : "var(--ink-muted)")};
  -webkit-tap-highlight-color: transparent;
  transition:
    color var(--dur-micro) var(--ease-silk),
    transform var(--dur-press) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      color: ${(p) => (p.$active ? "var(--on-candy)" : "var(--ink)")};
    }
  }

  &:active {
    transform: scale(0.97);
  }

  @media (prefers-reduced-motion: reduce) {
    &:active {
      transform: none;
    }
  }

  @media ${NARROW} {
    padding: 0 16px;
  }
`;

/* The active segment: a candy pill shared between the buttons via layoutId */
const TogglePill = styled(m.span)`
  position: absolute;
  inset: 0;
  z-index: 0;
  border-radius: var(--r-pill);
  background: var(--grad-candy);
  box-shadow: var(--candy-bevel);
`;

const ToggleLabel = styled.span`
  position: relative;
  z-index: 1;
`;

const ProjectsPanel = styled(m.div)`
  position: fixed;
  inset: 0;
  z-index: 15;
  overflow-y: auto;
  overflow-x: hidden;
  overscroll-behavior: contain;
  -webkit-overflow-scrolling: touch;
  /* same still lava as the page, so the scene simply falls away behind it */
  background: ${STILL_LAVA};
`;

const ProjectsPanelInner = styled.div`
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
  padding: calc(112px + env(safe-area-inset-top, 0px)) 0 96px;

  @media ${NARROW} {
    padding: calc(128px + env(safe-area-inset-top, 0px)) 0 72px;
  }
`;

const ProjectsPanelHeader = styled.div`
  margin-bottom: 28px;
`;

/* H3 recipe (spec §3.3) */
const ProjectsPanelTitle = styled(FadeUp)`
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: clamp(24px, 1vw + 18px, 30px);
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.15;
  text-transform: lowercase;
  color: var(--ink);
`;

const ProjectsPanelDesc = styled(FadeUp)`
  max-width: 52ch;
  margin: 8px 0 0;
  font-family: var(--font-sans);
  font-size: clamp(16px, 0.2vw + 15.3px, 17.5px);
  letter-spacing: -0.003em;
  line-height: 1.65;
  color: var(--ink-muted);
`;

/* Its reveal animates `translate`, which composes with the centring transform */
const ProgressContainer = styled(FadeUp)`
  position: absolute;
  right: 2rem;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  gap: 1rem;

  @media (max-width: 767px) {
    right: auto;
    left: 1rem;
    right: 1rem;
    bottom: 1rem;
    top: auto;
    transform: none;
    flex-direction: column;
    gap: 0.5rem;
  }

  /* portrait phones: the year wheel already says where you are, and the
     bar crowded it off the bottom of the screen */
  @media (max-width: 767px) and (orientation: portrait) {
    display: none;
  }

  @media (max-width: 767px) and (orientation: landscape) {
    position: absolute;
    right: 0.75rem;
    left: auto;
    top: 50%;
    bottom: auto;
    transform: translateY(-50%);
    flex-direction: row;
    gap: 0.5rem;
  }
`;

const ProgressTrack = styled.div`
  width: 4px;
  height: 200px;
  background: var(--hairline);
  border-radius: 2px;
  overflow: hidden;

  @media (max-width: 767px) {
    width: 100%;
    height: 4px;
  }

  @media (max-width: 767px) and (orientation: landscape) {
    width: 3px;
    height: 120px;
  }
`;

/* Fills by scaling (compositor-only) rather than resizing; --progress is 0..1 */
const ProgressFill = styled.div`
  width: 100%;
  height: 100%;
  background: var(--grad-candy);
  border-radius: 2px;
  transform-origin: center top;
  transform: scaleY(var(--progress, 0));
  transition: transform 0.1s var(--ease-silk);

  @media (max-width: 767px) {
    transform-origin: left center;
    transform: scaleX(var(--progress, 0));
  }

  @media (max-width: 767px) and (orientation: landscape) {
    transform-origin: center top;
    transform: scaleY(var(--progress, 0));
  }
`;

const ProgressYears = styled.div`
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  @media (max-width: 767px) {
    flex-direction: row;
    justify-content: space-between;
    width: 100%;
  }

  @media (max-width: 767px) and (orientation: landscape) {
    flex-direction: column;
    gap: 0.25rem;
  }
`;

/*
 * The year readout stays Sixtyfour (spec §3.3). It is smaller than the 13.5px
 * floor for --ink-faint, so inactive years use --ink-muted.
 */
const ProgressYear = styled.button<{ $active?: boolean }>`
  background: none;
  border: none;
  border-radius: var(--r-xs);
  color: ${(p) => (p.$active ? "var(--rose)" : "var(--ink-muted)")};
  font-size: 0.75rem;
  font-family: var(--font-display);
  cursor: pointer;
  padding: 0.25rem 0.5rem;
  transition: color var(--dur-micro) var(--ease-silk);
  text-align: left;

  @media (hover: hover) {
    &:hover {
      color: ${(p) => (p.$active ? "var(--rose)" : "var(--ink)")};
    }
  }

  /* the pixel glyphs need 11px to stay legible; tighter padding keeps the row on one line */
  @media (max-width: 767px) {
    font-size: 11px;
    padding: 0.15rem 0.125rem;
  }
`;

/* A few gentle nudges after load, then still: not an ambient loop */
const nudge = keyframes`
  0%, 100% { translate: 0 0; }
  50% { translate: 0 6px; }
`;

/* Positioned wrapper; its reveal's `translate` composes with the centring transform */
const ScrollHint = styled(FadeUp)<{ $isMobile?: boolean }>`
  position: absolute;
  bottom: ${(p) => (p.$isMobile ? "5rem" : "2rem")};
  left: 50%;
  transform: translateX(-50%);

  /* a hint, not a control: never block the cards beneath (beats OverlayUI's child rule) */
  && {
    pointer-events: none;
  }
`;

const ScrollHintInner = styled.div<{ $visible: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  color: var(--ink-faint);
  white-space: nowrap;
  opacity: ${(p) => (p.$visible ? 1 : 0)};
  transition: ${(p) =>
    p.$visible
      ? "opacity var(--dur-hover) var(--ease-silk)"
      : "opacity var(--dur-exit) var(--ease-exit)"};
`;

const ScrollIcon = styled.span`
  display: inline-block;
  font-size: 1.5rem;
  line-height: 1;
  color: var(--rose);

  @media (prefers-reduced-motion: no-preference) {
    animation: ${nudge} 2.4s var(--ease-sway) 600ms 3;
  }
`;
