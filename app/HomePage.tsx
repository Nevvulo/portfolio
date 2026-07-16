"use client";

import { SignedIn, SignedOut, SignInButton, UserButton } from "@clerk/nextjs";
import { m } from "framer-motion";
import { Menu, X } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { flushSync } from "react-dom";
import styled from "styled-components";
import NevuloLogoSrc from "@/assets/svg/nevulo-huge-bold-svg.svg";
import { GrainOverlay } from "@/components/backgrounds/GrainOverlay";
import { Magnetize, magnetGlow } from "@/components/effects/Magnetize";
import { SupporterBadge } from "@/components/badges/supporter-badge";
import { SupporterBadges } from "@/components/badges/supporter-badges";
import { BadgeType } from "@/constants/badges";
import { LightTheme } from "@/constants/theme";
import { SocialLinks } from "@/components/generics";
import { LoadingBox } from "@/components/generics/loading-box";
import { AuthenticatedHome } from "@/components/home/AuthenticatedHome";
import { ConsultancyForm } from "@/components/home/consultancy-form";
import { RotatingRole } from "@/components/home/rotating-role";
import { type BentoCardProps, BentoGrid } from "@/components/learn";
import { FeaturedProjectCard } from "@/components/project/featured-project";
import { ROUTES } from "@/constants/routes";
import type { DiscordWidget } from "@/types/discord";

const isLight = (theme: unknown) => theme === LightTheme;

interface HomeProps {
  discordWidget: DiscordWidget | null;
  // Static data for unauthenticated homepage (fetched at build/ISR time)
  staticLearnPosts: any[] | null;
  staticProjects: any[] | null;
  staticFeaturedSoftware: any[] | null;
  staticFeaturedGames: any[] | null;
  staticFeaturedContent: any[] | null;
}

const NAV_ITEMS = [
  { label: "Info", href: ROUTES.INFO },
  { label: "Explore", href: ROUTES.BLOG.ROOT },
  { label: "Work", href: ROUTES.WORK.ROOT },
  { label: "Projects", href: ROUTES.PROJECTS },
  { label: "Donate", href: "/support" },
];

const NAV_GLASS_TRANSITION = { duration: 0.3, ease: [0.16, 1, 0.3, 1] as const };
// Aggressive deceleration — fast launch, long settle
const INTRO_EASE = "cubic-bezier(0.12, 0.9, 0.15, 1)";

// Intro timings — the wordmark bars grow while the camera pulls back and must
// be fully grown by BARS_COMPLETE_AT of the zoom's duration.
const INTRO_ZOOM_DURATION_MS = 1300;
const INTRO_ZOOM_DELAY_MS = 500;
const BARS_COMPLETE_AT = 0.8;
/** Each bar row's grow time, as a fraction of the total bar window */
const BAR_GROW_PORTION = 0.55;

interface TitleBand {
  /** clip-path inset from the title's top, px */
  top: number;
  /** clip-path inset from the title's bottom, px */
  bottom: number;
  /** pill cap radius for the reveal front, px */
  radius: number;
}

/**
 * Measures the horizontal bar rows of the rendered Sixtyfour wordmark by
 * drawing it on an offscreen canvas and scanning for ink rows. The returned
 * bands are used to slice the real text into per-row reveals, so the geometry
 * matches the final render 1:1 (band boundaries land in the empty gaps
 * between bars, so ±1px of measurement noise is invisible).
 */
function measureTitleBarBands(title: HTMLElement, text: string): TitleBand[] | null {
  try {
    const cs = getComputedStyle(title);
    const fontSize = Number.parseFloat(cs.fontSize);
    if (!fontSize) return null;
    const SAMPLE = 160; // sample resolution in px, independent of on-screen size
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    const font = `${cs.fontWeight} ${SAMPLE}px ${cs.fontFamily}`;
    ctx.font = font;
    canvas.width = Math.min(Math.ceil(ctx.measureText(text).width) + 8, 4000);
    canvas.height = Math.ceil(SAMPLE * 1.5);
    ctx.font = font; // canvas resize resets state
    ctx.textBaseline = "top";
    ctx.fillStyle = "#fff";
    ctx.fillText(text, 0, 0);

    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    const inkRows: boolean[] = [];
    for (let y = 0; y < canvas.height; y++) {
      let ink = false;
      for (let x = 0; x < canvas.width; x += 2) {
        if ((data[(y * canvas.width + x) * 4 + 3] ?? 0) > 40) {
          ink = true;
          break;
        }
      }
      inkRows.push(ink);
    }

    const bands: Array<{ start: number; end: number }> = [];
    let start = -1;
    for (let y = 0; y <= canvas.height; y++) {
      const ink = y < canvas.height && inkRows[y];
      if (ink && start === -1) start = y;
      if (!ink && start !== -1) {
        bands.push({ start, end: y });
        start = -1;
      }
    }
    if (bands.length === 0) return null;

    const toPx = (v: number) => (v / SAMPLE) * fontSize;
    const titleHeight = title.clientHeight;
    return bands.map((band, i) => {
      // Extend each slice to the midpoint of the neighbouring gaps
      const previous = bands[i - 1];
      const next = bands[i + 1];
      const sliceTop = previous ? toPx((previous.end + band.start) / 2) : -titleHeight * 0.25;
      const sliceBottom = next ? toPx((band.end + next.start) / 2) : titleHeight * 1.25;
      return {
        top: sliceTop,
        bottom: titleHeight - sliceBottom,
        radius: toPx(band.end - band.start) / 2,
      };
    });
  } catch {
    return null;
  }
}

/**
 * Measures the left side bearing of the rendered wordmark's first glyph (px
 * from the layout box's left edge to the first ink) so content beneath can
 * align exactly with the first bar of "nevulo".
 */
function measureTitleInkLeft(title: HTMLElement, text: string): number | null {
  try {
    const cs = getComputedStyle(title);
    const fontSize = Number.parseFloat(cs.fontSize);
    if (!fontSize) return null;
    const SAMPLE = 160;
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return null;
    const font = `${cs.fontWeight} ${SAMPLE}px ${cs.fontFamily}`;
    ctx.font = font;
    canvas.width = Math.ceil(SAMPLE * 1.2); // first glyph is enough
    canvas.height = Math.ceil(SAMPLE * 1.5);
    ctx.font = font;
    ctx.textBaseline = "top";
    ctx.fillStyle = "#fff";
    ctx.fillText(text, 0, 0);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);
    for (let x = 0; x < canvas.width; x++) {
      for (let y = 0; y < canvas.height; y += 2) {
        if ((data[(y * canvas.width + x) * 4 + 3] ?? 0) > 40) {
          return (x / SAMPLE) * fontSize;
        }
      }
    }
    return null;
  } catch {
    return null;
  }
}

/**
 * Cursor-following background glow. A pre-painted radial gradient moved with
 * translate3d only (no repaints), lerped through rAF for a slight trailing
 * parallax feel. While a Magnetize element is latched, the glow shrinks and
 * snaps onto that element's center instead of trailing the raw cursor.
 */
function MouseGlow() {
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    if (window.matchMedia("(hover: none)").matches) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let targetX = window.innerWidth / 2;
    let targetY = window.innerHeight * 0.4;
    let x = targetX;
    let y = targetY;
    let scale = 1;
    let raf = 0;

    const tick = () => {
      let tx = targetX;
      let ty = targetY;
      let targetScale = 1;
      const latched = magnetGlow.active;
      if (latched?.el.isConnected) {
        const rect = latched.el.getBoundingClientRect();
        tx = rect.left + rect.width / 2;
        ty = rect.top + rect.height / 2;
        targetScale = latched.scale;
      }
      x += (tx - x) * (latched ? 0.22 : 0.16);
      y += (ty - y) * (latched ? 0.22 : 0.16);
      scale += (targetScale - scale) * 0.15;
      el.style.transform = `translate3d(${x - 380}px, ${y - 380}px, 0) scale(${scale.toFixed(4)})`;
      if (
        Math.abs(tx - x) > 0.5 ||
        Math.abs(ty - y) > 0.5 ||
        Math.abs(targetScale - scale) > 0.002
      ) {
        raf = requestAnimationFrame(tick);
      } else {
        raf = 0;
      }
    };

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      el.style.opacity = "1";
      if (!raf) raf = requestAnimationFrame(tick);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    return () => {
      window.removeEventListener("pointermove", onMove);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return <GlowOrb ref={ref} aria-hidden="true" />;
}

export default function Home({ discordWidget, staticLearnPosts, staticProjects, staticFeaturedSoftware, staticFeaturedGames, staticFeaturedContent }: HomeProps) {
  // Intro: skull front and center, then the whole page zooms outward into place
  const [introPhase, setIntroPhase] = useState<"idle" | "zoom" | "done">("idle");
  const zoomStageRef = useRef<HTMLDivElement>(null);
  const introVeilRef = useRef<HTMLDivElement>(null);
  const heroLogoRef = useRef<HTMLDivElement>(null);
  const heroTitleRef = useRef<HTMLHeadingElement>(null);
  // Per-bar-row reveal slices of the wordmark, measured from the real font
  const [titleSlices, setTitleSlices] = useState<TitleBand[] | null>(null);
  const sliceRefs = useRef<(HTMLSpanElement | null)[]>([]);
  // Left inset of the wordmark's first bar — aligns the sub-row with it
  const [subIndent, setSubIndent] = useState<number | null>(null);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const title = heroTitleRef.current;
      if (!title) return;
      const fontSize = getComputedStyle(title).fontSize;
      try {
        await Promise.race([
          document.fonts.load(`400 ${fontSize} "Sixtyfour"`),
          new Promise((resolve) => setTimeout(resolve, 2000)),
        ]);
      } catch {
        /* use whatever is rendered */
      }
      if (cancelled) return;
      const indent = measureTitleInkLeft(title, "nevulo");
      if (indent !== null) setSubIndent(indent);
    })();
    return () => {
      cancelled = true;
    };
  }, []);

  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  // When the hero skull scrolls out of view, a small skull docks into the navbar
  const [heroSkullVisible, setHeroSkullVisible] = useState(true);

  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const mobileMenuRef = useRef<HTMLDivElement>(null);

  // Decide before first paint whether the intro runs (once per session)
  useLayoutEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    // TEMP: intro replays on every refresh for design review — restore the
    // sessionStorage gate below before shipping.
    const seen = false;
    // try {
    //   seen = sessionStorage.getItem("nevulo-intro") === "1";
    // } catch {
    //   /* private browsing */
    // }
    if (reducedMotion || seen) {
      setIntroPhase("done");
      return;
    }
    try {
      sessionStorage.setItem("nevulo-intro", "1");
    } catch {
      /* private browsing */
    }
    setIntroPhase("zoom");
  }, []);

  // Drive the intro with WAAPI — transform/opacity only, fully compositor-bound.
  // The whole page is one "camera": we zoom in on the hero skull's FINAL
  // position (so it starts big and centered) and pull back to identity. The
  // wordmark is genuinely next to the skull the entire time, so it emerges
  // from the skull's right side as the camera retreats.
  useEffect(() => {
    if (introPhase !== "zoom") return;
    const stage = zoomStageRef.current;
    const veil = introVeilRef.current;
    const target = heroLogoRef.current;
    const title = heroTitleRef.current;
    if (!stage || !veil || !target || !title) {
      setIntroPhase("done");
      return;
    }

    // Block scrolling for the intro WITHOUT overflow:hidden — hiding the
    // scrollbar mid-intro shifts the layout (CLS); the scrollbar stays put
    const preventScroll = (e: Event) => e.preventDefault();
    const preventScrollKeys = (e: KeyboardEvent) => {
      if ([" ", "PageDown", "PageUp", "ArrowDown", "ArrowUp", "Home", "End"].includes(e.key)) {
        e.preventDefault();
      }
    };
    window.addEventListener("wheel", preventScroll, { passive: false });
    window.addEventListener("touchmove", preventScroll, { passive: false });
    window.addEventListener("keydown", preventScrollKeys);
    const unlockScroll = () => {
      window.removeEventListener("wheel", preventScroll);
      window.removeEventListener("touchmove", preventScroll);
      window.removeEventListener("keydown", preventScrollKeys);
    };

    let cancelled = false;
    const animations: Animation[] = [];

    const run = async () => {
      // The bar geometry comes from the real font — wait for it (veil + skull
      // cover this), but never block the intro on a slow font
      const fontSize = getComputedStyle(title).fontSize;
      try {
        await Promise.race([
          document.fonts.load(`400 ${fontSize} "Sixtyfour"`),
          new Promise((resolve) => setTimeout(resolve, 1500)),
        ]);
      } catch {
        /* fall back to whatever is rendered */
      }
      if (cancelled) return;

      // Measure everything before any transform is applied
      const rect = target.getBoundingClientRect();
      if (rect.width === 0) {
        setIntroPhase("done");
        unlockScroll();
        return;
      }
      const bands = measureTitleBarBands(title, "nevulo") ?? [
        // Fallback: a single full-height wipe
        { top: -8, bottom: -8, radius: 8 },
      ];

      // Mount the slice elements synchronously so we can animate them now
      flushSync(() => setTitleSlices(bands));
      if (cancelled) return;

      // Zoom such that the skull starts centered at ~32vmin
      const vmin = Math.min(window.innerWidth, window.innerHeight);
      const startSize = Math.max(180, Math.min(vmin * 0.32, 300));
      const scale = Math.max(1.6, startSize / rect.width);
      const logoCx = rect.left + rect.width / 2;
      const logoCy = rect.top + rect.height / 2;
      const tx = window.innerWidth / 2 - scale * logoCx;
      const ty = window.innerHeight / 2 - scale * logoCy;

      // The veil (with its own centered skull, visible from first paint) fades
      // to hand off to the page skull in the identical spot, holds a beat,
      // then the camera pulls back
      const stageAnimation = stage.animate(
        [
          { transform: `translate3d(${tx}px, ${ty}px, 0) scale(${scale})` },
          { transform: "translate3d(0px, 0px, 0) scale(1)" },
        ],
        {
          duration: INTRO_ZOOM_DURATION_MS,
          delay: INTRO_ZOOM_DELAY_MS,
          easing: INTRO_EASE,
          fill: "both",
        },
      );
      animations.push(stageAnimation);

      animations.push(
        veil.animate([{ opacity: 1 }, { opacity: 0 }], {
          duration: 300,
          delay: 350,
          easing: "ease-out",
          fill: "both",
        }),
      );

      // Each bar row of the wordmark grows rightward while the camera pulls
      // back, all rows fully grown by BARS_COMPLETE_AT of the zoom
      const sliceEls = sliceRefs.current.filter((el): el is HTMLSpanElement => Boolean(el));
      const barWindow = INTRO_ZOOM_DURATION_MS * BARS_COMPLETE_AT;
      const growDuration = Math.max(180, barWindow * BAR_GROW_PORTION);
      const stagger =
        sliceEls.length > 1 ? (barWindow - growDuration) / (sliceEls.length - 1) : 0;
      sliceEls.forEach((el, i) => {
        const band = bands[i];
        if (!band) return;
        animations.push(
          el.animate(
            [
              {
                clipPath: `inset(${band.top}px 100% ${band.bottom}px 0px round ${band.radius}px)`,
              },
              {
                clipPath: `inset(${band.top}px 0% ${band.bottom}px 0px round ${band.radius}px)`,
              },
            ],
            {
              duration: growDuration,
              delay: INTRO_ZOOM_DELAY_MS + i * stagger,
              easing: INTRO_EASE,
              fill: "both",
            },
          ),
        );
      });

      await Promise.allSettled(animations.map((a) => a.finished));
      if (cancelled) return;
      setIntroPhase("done");
      setTitleSlices(null);
      unlockScroll();
      // Release the stage's compositor layer — it ends at identity so the
      // cancel is invisible. The veil/slice animations are deliberately NOT
      // cancelled: they hold their end states until React unmounts them;
      // cancelling now would flash their natural states for one frame.
      stageAnimation.cancel();
    };
    run();

    return () => {
      cancelled = true;
      unlockScroll();
      for (const animation of animations) {
        animation.cancel();
      }
    };
  }, [introPhase]);

  // Close mobile menu when clicking outside
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    if (mobileMenuOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [mobileMenuOpen]);

  // Dock a small skull into the navbar once the hero skull scrolls off screen
  useEffect(() => {
    const el = heroLogoRef.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    const observer = new IntersectionObserver(
      (entries) => {
        const entry = entries[entries.length - 1];
        setHeroSkullVisible(entry?.isIntersecting ?? true);
      },
      { rootMargin: "-64px 0px 0px 0px", threshold: 0 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Use static data from ISR (no Convex subscription for anonymous visitors)
  const allLearnPosts = staticLearnPosts;
  const learnPosts = allLearnPosts?.filter((p: any) => p.contentType !== "news");

  // Get first 5 posts for homepage learn section (excluding shorts)
  const latestLearnPosts = learnPosts?.filter((p) => !p.labels?.includes("short"))?.slice(0, 5) ?? [];


  // Use static data from ISR
  const projects = staticProjects;
  const featuredProjects = projects?.filter((p: any) =>
    p.slug === "unloan" || p.slug === "flux" || p.slug === "compass"
  ) ?? [];

  const featuredSoftware = staticFeaturedSoftware;

  return (
    <>
      {/* Authenticated users see personalized dashboard */}
      <SignedIn>
        <AuthenticatedHome
          discordWidget={discordWidget}
          allWidgetPosts={allLearnPosts}
          featuredContent={staticFeaturedContent}
          featuredGames={staticFeaturedGames}
        />
      </SignedIn>

      {/* Non-authenticated users see the marketing homepage */}
      <SignedOut>
          <>
            <TopNavBar $hidden={introPhase === "zoom"} $scrolled={!heroSkullVisible}>
            {/* Mobile hamburger menu */}
            <MobileMenuWrapper ref={mobileMenuRef}>
              <HamburgerButton
                onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
                aria-label="Toggle menu"
              >
                {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
              </HamburgerButton>
              {mobileMenuOpen && (
                <MobileMenu>
                  <MobileNavLink href={ROUTES.INFO} onClick={() => setMobileMenuOpen(false)}>
                    Info
                  </MobileNavLink>
                  <MobileNavLink href={ROUTES.BLOG.ROOT} onClick={() => setMobileMenuOpen(false)}>
                    Explore
                  </MobileNavLink>
                  <MobileNavLink
                    href={ROUTES.WORK.ROOT}
                    onClick={() => setMobileMenuOpen(false)}
                  >
                    Work
                  </MobileNavLink>
                  <MobileNavLink href={ROUTES.PROJECTS} onClick={() => setMobileMenuOpen(false)}>
                    Projects
                  </MobileNavLink>
                  <MobileNavLink href="/support" onClick={() => setMobileMenuOpen(false)}>
                    Donate
                  </MobileNavLink>
                  <SignedIn>
                    <MobileMenuSeparator />
                    <MobileBadgesSection>
                      <SupporterBadges direction="column" showLabels size="small" />
                    </MobileBadgesSection>
                  </SignedIn>
                </MobileMenu>
              )}
            </MobileMenuWrapper>

            {/* Desktop nav — left-aligned to the hero column; skull docks in on scroll */}
            <NavInner>
              <NavSkullSlot $visible={!heroSkullVisible} aria-hidden={heroSkullVisible}>
                <Image src={NevuloLogoSrc} alt="" width={26} height={26} />
              </NavSkullSlot>
              <DesktopNavLinks onMouseLeave={() => setHoveredNav(null)}>
                {hoveredNav === null && (
                  <NavGlass
                    layoutId="nav-glass"
                    transition={NAV_GLASS_TRANSITION}
                    style={{ borderRadius: 999 }}
                  />
                )}
                {NAV_ITEMS.map((item) => (
                  <Magnetize key={item.label} move={false}>
                    <NavItem onMouseEnter={() => setHoveredNav(item.label)}>
                      {hoveredNav === item.label && (
                        <NavGlass
                          layoutId="nav-glass"
                          transition={NAV_GLASS_TRANSITION}
                          style={{ borderRadius: 999 }}
                        />
                      )}
                      <NavLink href={item.href}>{item.label}</NavLink>
                    </NavItem>
                  </Magnetize>
                ))}
              </DesktopNavLinks>
            </NavInner>

            {/* Auth container - always visible */}
            <AuthContainer>
              <SignedOut>
                <SignInButton mode="modal">
                  <LoginButton>login</LoginButton>
                </SignInButton>
              </SignedOut>
              <SignedIn>
                <DesktopOnly>
                  <SupporterBadges size="small" expandOnHover />
                </DesktopOnly>
                <UserButton
                  afterSignOutUrl="/"
                  appearance={{
                    elements: {
                      avatarBox: {
                        width: "28px",
                        height: "28px",
                      },
                    },
                  }}
                >
                  <UserButton.MenuItems>
                    <UserButton.Link
                      href="/account"
                      label="My Account"
                      labelIcon={<AccountIcon />}
                    />
                  </UserButton.MenuItems>
                </UserButton>
              </SignedIn>
            </AuthContainer>
          </TopNavBar>

          <BackgroundImage aria-hidden="true" />
          <HeroImageFrame aria-hidden="true" $visible={heroSkullVisible} />
          <GrainOverlay />
          <MouseGlow />

          <ZoomStage ref={zoomStageRef}>
          {/* Hero Section */}
          <Section>
            <SectionContent>
              <HeroContainer>
                {/* IndieWeb h-card microformat for identity verification */}
                <div className="h-card" style={{ position: "absolute", width: 1, height: 1, overflow: "hidden", clip: "rect(0,0,0,0)", whiteSpace: "nowrap" }}>
                  <a className="u-url" rel="me" href="https://nev.so">Blake</a>
                  <a rel="me" href="https://lounge.nev.so/@nevulo">Mastodon</a>
                  <a rel="me" href="https://github.com/Nevvulo">GitHub</a>
                </div>

                <HeaderContainer>
                  <TitleRow>
                    {/* No entrance animation here — the intro camera zoom IS the
                        entrance, and the skull must be visible under the veil */}
                    <div
                      style={{ display: "flex", alignItems: "flex-start", gap: "12px", width: "100%" }}
                    >
                      <LogoWrapper
                        ref={heroLogoRef}
                        style={{ opacity: heroSkullVisible ? 1 : 0 }}
                      >
                        <Image
                          src={NevuloLogoSrc}
                          alt="Nevulo Logo"
                          width={104}
                          height={104}
                          priority
                        />
                      </LogoWrapper>
                      <TitleColumn>
                        <NevuloTitle ref={heroTitleRef}>
                          {/* Real text — hidden only while the bar slices animate */}
                          <TitleBase style={{ opacity: introPhase === "zoom" ? 0 : 1 }}>
                            nevulo
                          </TitleBase>
                          {introPhase === "zoom" &&
                            titleSlices?.map((band, i) => (
                              <TitleSlice
                                // biome-ignore lint/suspicious/noArrayIndexKey: slices are positional bar rows
                                key={i}
                                ref={(el) => {
                                  sliceRefs.current[i] = el;
                                }}
                                aria-hidden="true"
                                style={{
                                  clipPath: `inset(${band.top}px 100% ${band.bottom}px 0px round ${band.radius}px)`,
                                }}
                              >
                                nevulo
                              </TitleSlice>
                            ))}
                        </NevuloTitle>
                        <HeroSubRow
                          style={subIndent !== null ? { paddingLeft: subIndent } : undefined}
                        >
                          {/* Socials fade in after the intro, then the tagline
                              blurs in from nothing and starts rotating */}
                          <RotatingRole start={introPhase === "done"} />
                          <HeroReveal
                            data-hero-reveal
                            $visible={introPhase === "done"}
                            $delay={150}
                          >
                            <HeroSocials>
                              <SocialLinks direction="row" magnetize />
                            </HeroSocials>
                          </HeroReveal>
                        </HeroSubRow>
                      </TitleColumn>
                    </div>
                  </TitleRow>
                </HeaderContainer>
              </HeroContainer>
            </SectionContent>
          </Section>

          {/* Learn Section */}
          <Section>
            <LearnSectionContent>
              <LearnSectionHeader>
                <LearnTitle>explore</LearnTitle>
                <ViewAllLink href="/learn">View all →</ViewAllLink>
              </LearnSectionHeader>

              {latestLearnPosts.length > 0 ? (
                <BentoGrid posts={latestLearnPosts as BentoCardProps[]} />
              ) : (
                <SkeletonBentoGrid>
                  <SkeletonBentoCard $cols={3} $rows={2} />
                  <SkeletonBentoCard $cols={2} $rows={2} />
                  <SkeletonBentoCard $cols={2} $rows={1} />
                  <SkeletonBentoCard $cols={2} $rows={1} />
                  <SkeletonBentoCard $cols={1} $rows={1} />
                </SkeletonBentoGrid>
              )}
            </LearnSectionContent>
          </Section>

          {/* Software & Games Section */}
          <Section>
            <SoftwareSectionContent>
              <SectionHeader>
                <SectionTitle>
                  <SectionTitleSecondary>projects</SectionTitleSecondary>
                </SectionTitle>
              </SectionHeader>

              <SoftwareGrid>
                {!featuredSoftware ? (
                  // Loading skeleton
                  <>
                    <SoftwareCardSkeleton $size="featured" />
                    <SoftwareCardSkeleton $size="medium" />
                    <SoftwareCardSkeleton $size="medium" />
                    <SoftwareCardSkeleton $size="small" />
                    <SoftwareCardSkeleton $size="small" />
                  </>
                ) : (
                  featuredSoftware.map((sw) => {
                    const accent = sw.accentColor ?? "#6366f1";
                    // Only order exactly 0 should be hero (strict check)
                    const isHero = typeof sw.order === "number" && sw.order === 0;
                    const size = isHero ? "hero" : (sw.displaySize ?? "medium");
                    const isComingSoon = sw.status === "coming-soon";
                    const isGame = sw.type === "game";
                    const hasBanner = !!sw.bannerUrl;

                    // Determine href based on openExternally flag
                    const getHref = () => {
                      if (sw.openExternally) {
                        if (isGame && sw.links?.roblox) return sw.links.roblox;
                        if (sw.links?.website) return sw.links.website;
                        if (sw.links?.github) return sw.links.github;
                      }
                      return isComingSoon ? undefined : `/projects/${sw.slug}`;
                    };
                    const href = getHref();
                    const isExternal = href?.startsWith("http");
                    const statusMap: Record<string, "active" | "beta" | "soon"> = {
                      "active": "active",
                      "beta": "beta",
                      "coming-soon": "soon",
                    };
                    const statusLabel: Record<string, string> = {
                      "active": "Active",
                      "beta": "WIP",
                      "coming-soon": "Idea",
                    };

                    // Hero cards use different content wrapper with banner as full background
                    const ContentWrapper = isHero ? SoftwareHeroContent : (hasBanner ? SoftwareCardContentWithBanner : SoftwareCardContent);

                    return (
                      <Magnetize key={sw.id} shimmer disabled={isComingSoon}>
                      <SoftwareCard
                        $size={size}
                        $accent={accent}
                        $comingSoon={isComingSoon}
                        $hasBanner={hasBanner}
                        $isHero={isHero}
                        $heroBanner={isHero ? sw.bannerUrl : undefined}
                        href={isComingSoon ? undefined : href}
                        target={isExternal ? "_blank" : undefined}
                      >
                        <SoftwareCardGlow $color={accent} />
                        {hasBanner && !isHero && <SoftwareCardBanner $src={sw.bannerUrl!} />}
                        <ContentWrapper>
                          {!hasBanner && !isHero && sw.logoUrl && (
                            <SoftwareIcon $color={accent}>
                              <img src={sw.logoUrl} alt={sw.name} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 10 }} />
                            </SoftwareIcon>
                          )}
                          {((sw.status !== "archived" && statusMap[sw.status] !== "active") ||
                            (sw.platforms && sw.platforms.length > 0)) && (
                            <SoftwareBadgeRow>
                              {sw.status !== "archived" && statusMap[sw.status] !== "active" && (
                                <SoftwareStatus $status={statusMap[sw.status] ?? "active"}>
                                  {statusLabel[sw.status] ?? sw.status}
                                </SoftwareStatus>
                              )}
                              {sw.platforms?.map((platform) => (
                                <SoftwarePlatformBadge key={platform}>{platform}</SoftwarePlatformBadge>
                              ))}
                            </SoftwareBadgeRow>
                          )}
                          {isHero ? (
                            <>
                              <SoftwareHeroTitleRow>
                                {sw.logoUrl && (
                                  <SoftwareHeroIcon>
                                    <img src={sw.logoUrl} alt={sw.name} style={{ width: "100%", height: "100%", objectFit: "cover", borderRadius: 10 }} />
                                  </SoftwareHeroIcon>
                                )}
                                <SoftwareHeroTitle>{sw.name}</SoftwareHeroTitle>
                                <SoftwareBadge $color={accent}>{sw.type.toUpperCase()}</SoftwareBadge>
                              </SoftwareHeroTitleRow>
                              <SoftwareHeroDesc>{sw.shortDescription}</SoftwareHeroDesc>
                            </>
                          ) : (
                            <>
                              <SoftwareTitleRow>
                                <SoftwareTitle>{sw.name}</SoftwareTitle>
                                <SoftwareBadge $color={accent}>{sw.type.toUpperCase()}</SoftwareBadge>
                              </SoftwareTitleRow>
                              <SoftwareDesc>{sw.shortDescription}</SoftwareDesc>
                            </>
                          )}
                          {sw.stats && (sw.stats.players || sw.stats.downloads || sw.stats.stars) && (
                            <SoftwareStats>
                              {sw.stats.players != null && (
                                <SoftwareStat>
                                  <span>{sw.stats.players.toLocaleString()}</span>
                                  <label>Players</label>
                                </SoftwareStat>
                              )}
                              {sw.stats.downloads != null && (
                                <SoftwareStat>
                                  <span>{sw.stats.downloads.toLocaleString()}</span>
                                  <label>Downloads</label>
                                </SoftwareStat>
                              )}
                              {sw.stats.stars != null && (
                                <SoftwareStat>
                                  <span>{sw.stats.stars.toLocaleString()}</span>
                                  <label>Stars</label>
                                </SoftwareStat>
                              )}
                            </SoftwareStats>
                          )}
                        </ContentWrapper>
                        <SoftwareCardScanlines />
                      </SoftwareCard>
                      </Magnetize>
                    );
                  })
                )}
              </SoftwareGrid>
            </SoftwareSectionContent>
          </Section>

          {/* Work History Section */}
          <Section>
            <WorkSectionContent>
              <SectionHeader>
                <SectionTitle>
                  <SectionTitleSecondary>work</SectionTitleSecondary>
                </SectionTitle>
                <ViewAllLink href={ROUTES.WORK.ROOT}>View full timeline →</ViewAllLink>
              </SectionHeader>

              <WorkGrid>
                {featuredProjects.length === 0 ? (
                  // Loading placeholders in the same formation as the loaded state
                  <>
                    <WorkCardSkeleton $featured />
                    <WorkSideCards>
                      <WorkCardSkeleton />
                      <WorkCardSkeleton $small />
                    </WorkSideCards>
                  </>
                ) : (
                  <>
                    {/* Featured Current Work - Unloan */}
                    {featuredProjects[0] && (
                      <Magnetize shimmer>
                        <FeaturedProjectCard
                          project={featuredProjects[0]}
                          href={`/work?expand=${featuredProjects[0].slug}`}
                        />
                      </Magnetize>
                    )}

                    {/* Side Cards - Flux then Compass */}
                    <WorkSideCards>
                      {/* Flux */}
                      {featuredProjects.find(p => p.slug === "flux") && (
                        <Magnetize shimmer>
                          <FeaturedProjectCard
                            project={featuredProjects.find(p => p.slug === "flux")!}
                            href="/work?expand=flux"
                            isSmaller
                          />
                        </Magnetize>
                      )}
                      {/* Compass - smallest */}
                      {featuredProjects.find(p => p.slug === "compass") && (
                        <Magnetize shimmer>
                          <FeaturedProjectCard
                            project={featuredProjects.find(p => p.slug === "compass")!}
                            href="/work?expand=compass"
                            isSmallest
                          />
                        </Magnetize>
                      )}
                    </WorkSideCards>
                  </>
                )}
              </WorkGrid>
            </WorkSectionContent>
          </Section>

          {/* Consultancy Section */}
          <Section>
            <ConsultancySectionContent>
              <ConsultancyGrid>
                <ConsultancyPitch>
                  <ConsultancyHook>
                    Are you interested in working together? Got an idea you'd like to see flourish
                    in the real world?
                  </ConsultancyHook>
                  <ConsultancyText>
                    I'm a freelancer/contractor with open availability, and we can work to bring
                    your idea to life!
                  </ConsultancyText>
                  <ConsultancyText>
                    Send through your idea or wireframes. I can give you a quote within a few
                    days, and I can turn it into a functional website or app.
                  </ConsultancyText>
                  <ConsultancyTerms href="/consultancy">
                    Terms and conditions apply.
                  </ConsultancyTerms>
                </ConsultancyPitch>

                {/* Functional surface — shimmer + latch highlight only, no movement */}
                <Magnetize shimmer move={false}>
                  <ConsultancyForm />
                </Magnetize>
              </ConsultancyGrid>
            </ConsultancySectionContent>
          </Section>

          {/* Support Section */}
          <Section>
            <SupportSectionContent>
              <SupportHeader>
                <SupportTitle>
                  <span>support</span>
                  <SupportNevuloGroup>
                    <SupportLogo src={NevuloLogoSrc.src ?? NevuloLogoSrc} alt="Nevulo Logo" />
                    nevulo
                  </SupportNevuloGroup>
                </SupportTitle>
                <SupportSubtitle>
                  Get exclusive perks, early access, and help support my work
                </SupportSubtitle>
              </SupportHeader>

              <SupportTiers>
                <Magnetize shimmer>
                <SupportTierCard href="/support" $featured>
                  <SupporterBadge type={BadgeType.SUPER_LEGEND} size="medium" showLabel />
                  <TierPrice>
                    $5<span>/mo</span>
                  </TierPrice>
                  <TierPerks>
                    <TierPerk>Exclusive Discord role & channels</TierPerk>
                    <TierPerk>Vault access - downloads & resources</TierPerk>
                    <TierPerk>Early access to games & content</TierPerk>
                    <TierPerk>Special badge on your profile</TierPerk>
                  </TierPerks>
                  <TierCTA>Learn More →</TierCTA>
                </SupportTierCard>
                </Magnetize>
              </SupportTiers>
            </SupportSectionContent>
          </Section>
          </ZoomStage>

          {/* Intro veil: shows the skull from the very first paint, then fades
              to hand off to the identically-positioned page skull beneath */}
          {introPhase !== "done" && (
            <IntroOverlay data-intro-overlay aria-hidden="true">
              <IntroVeil ref={introVeilRef}>
                <IntroSkull>
                  <Image src={NevuloLogoSrc} alt="" width={280} height={280} priority />
                </IntroSkull>
              </IntroVeil>
            </IntroOverlay>
          )}
          <noscript>
            <style>{`[data-intro-overlay]{display:none!important}[data-hero-reveal]{opacity:1!important;transform:none!important}`}</style>
          </noscript>
        </>
      </SignedOut>
    </>
  );
}

// Simple account icon for UserButton menu
const AccountIcon = () => (
  <svg
    width="14"
    height="14"
    viewBox="0 0 24 24"
    fill="none"
    stroke="currentColor"
    strokeWidth="2"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />
    <circle cx="12" cy="7" r="4" />
  </svg>
);

const TopNavBar = styled.nav<{ $hidden?: boolean; $scrolled?: boolean }>`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 48px;
  padding: 12px 1rem;
  padding-top: calc(12px + env(safe-area-inset-top, 0px));
  background: transparent;
  z-index: 999;
  opacity: ${(props) => (props.$hidden ? 0 : 1)};
  /* Hide instantly (must never linger over the intro), fade in on reveal */
  transition: ${(props) => (props.$hidden ? "none" : "opacity 0.6s ease 0.2s")};

  /* Soft scrim so scrolled content doesn't collide with the links — only
     visible once the page is scrolled (opacity toggle keeps it compositor-only) */
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    height: 140%;
    background: ${(props) =>
      props.theme.background === "#fff"
        ? "linear-gradient(to bottom, rgba(255, 255, 255, 0.92) 0%, rgba(255, 255, 255, 0.55) 60%, transparent 100%)"
        : "linear-gradient(to bottom, rgba(16, 13, 27, 0.92) 0%, rgba(16, 13, 27, 0.55) 60%, transparent 100%)"};
    backdrop-filter: blur(8px);
    -webkit-backdrop-filter: blur(8px);
    mask-image: linear-gradient(to bottom, black 0%, black 60%, transparent 100%);
    -webkit-mask-image: linear-gradient(to bottom, black 0%, black 60%, transparent 100%);
    opacity: ${(props) => (props.$scrolled ? 1 : 0)};
    transition: opacity 0.4s ease;
    pointer-events: none;
    z-index: -1;
  }
`;

/** Aligns the navbar contents with the hero's 900px column, links flush left */
const NavInner = styled.div`
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: flex-start;
`;

/** Docked navbar skull — appears when the hero skull scrolls out of view */
const NavSkullSlot = styled.div<{ $visible: boolean }>`
  display: flex;
  align-items: center;
  overflow: hidden;
  max-width: ${(props) => (props.$visible ? "38px" : "0px")};
  opacity: ${(props) => (props.$visible ? 1 : 0)};
  transform: ${(props) => (props.$visible ? "translateY(0) scale(1)" : "translateY(8px) scale(0.6)")};
  transition:
    max-width 0.3s cubic-bezier(0.16, 1, 0.3, 1),
    opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1),
    transform 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  filter: ${(props) => (props.theme.background === "#fff" ? "invert(1)" : "none")};

  img {
    margin-right: 12px;
    flex-shrink: 0;
  }

  @media (max-width: 650px) {
    display: none;
  }
`;

const DesktopNavLinks = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;

  @media (max-width: 650px) {
    display: none;
  }
`;

const NavItem = styled.div`
  position: relative;
  display: flex;
`;

/**
 * The shared liquid-glass pill. Lives behind every link when idle, morphs to
 * the hovered link via framer-motion layout projection (transform-only FLIP).
 */
const NavGlass = styled(m.span)`
  position: absolute;
  inset: 0;
  z-index: 0;
  background: ${(props) =>
    props.theme.background === "#fff" ? "rgba(20, 18, 31, 0.05)" : "rgba(255, 255, 255, 0.06)"};
  border: 1px solid
    ${(props) =>
      props.theme.background === "#fff" ? "rgba(20, 18, 31, 0.1)" : "rgba(255, 255, 255, 0.08)"};
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(16px) saturate(1.4);
  -webkit-backdrop-filter: blur(16px) saturate(1.4);
  pointer-events: none;
`;

const NavLink = styled(Link)`
  position: relative;
  z-index: 1;
  display: block;
  padding: 8px 15px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  color: ${(props) => props.theme.contrast};
  text-decoration: none;
  opacity: 0.7;
  transition: opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1);

  &:hover {
    opacity: 1;
  }
`;

const MobileMenuWrapper = styled.div`
  position: absolute;
  left: 1rem;
  display: none;
  z-index: 10000;

  @media (max-width: 650px) {
    display: flex;
    align-items: center;
  }
`;

const HamburgerButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  border: none;
  color: ${(props) => props.theme.contrast};
  padding: 0;
  cursor: pointer;
  opacity: 0.8;
  transition: opacity 0.2s ease;

  &:hover {
    opacity: 1;
  }
`;

const MobileMenu = styled.div`
  position: absolute;
  top: calc(100% + 8px);
  left: 0;
  background: ${(props) => props.theme.menuBackground};
  backdrop-filter: blur(10px);
  border: 1px solid ${(props) => props.theme.menuBorder};
  border-radius: 8px;
  padding: 0.5rem 0;
  min-width: 150px;
  box-shadow: 0 4px 20px ${(props) => props.theme.menuShadow};
  z-index: 10000;
`;

const MobileNavLink = styled(Link)`
  display: block;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: ${(props) => props.theme.contrast};
  text-decoration: none;
  padding: 0.75rem 1rem;
  opacity: 0.7;
  transition: all 0.2s ease;

  &:hover {
    opacity: 1;
    background: rgba(79, 77, 193, 0.1);
  }
`;

const MobileMenuSeparator = styled.div`
  height: 1px;
  background: rgba(79, 77, 193, 0.2);
  margin: 0.5rem 1rem;
`;

const MobileBadgesSection = styled.div`
  padding: 0.5rem 1rem 0.75rem;

  > div {
    align-items: flex-start;
  }
`;

const AuthContainer = styled.div`
  position: absolute;
  right: 1rem;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const DesktopOnly = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;

  @media (max-width: 650px) {
    display: none;
  }
`;

const LoginButton = styled.button`
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  color: ${(props) => props.theme.contrast};
  background: rgba(79, 77, 193, 0.2);
  border: 1px solid rgba(79, 77, 193, 0.4);
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s ease;

  &:hover {
    background: rgba(79, 77, 193, 0.3);
    border-color: rgba(79, 77, 193, 0.6);
  }
`;

/** Column holding the wordmark and the row beneath it (keeps them left-aligned) */
const TitleColumn = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
  min-width: 0;
  flex: 1;
`;

/** Fades hero secondary content in once the intro completes */
const HeroReveal = styled.div<{ $visible: boolean; $delay?: number }>`
  opacity: ${(props) => (props.$visible ? 1 : 0)};
  transform: ${(props) => (props.$visible ? "translateY(0)" : "translateY(10px)")};
  transition:
    opacity 0.7s cubic-bezier(0.16, 1, 0.3, 1) ${(props) => props.$delay ?? 0}ms,
    transform 0.7s cubic-bezier(0.16, 1, 0.3, 1) ${(props) => props.$delay ?? 0}ms;
`;

/** Tagline with the social icons stacked beneath it, flush with the wordmark's
    first bar. The static padding approximates Sixtyfour's left side bearing;
    the runtime-measured value (inline style) replaces it once fonts load. */
const HeroSubRow = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  padding-left: calc(clamp(44px, 8.5vw, 124px) * 0.055);
`;

/** Scales the shared SocialLinks down (~40%) and keeps them compact-left */
const HeroSocials = styled.div`
  a {
    flex: 0 0 auto;
  }

  svg {
    width: min(4.5vw, 23px) !important;
    height: min(4.5vw, 23px) !important;
    margin: 0.3em 0.75em 0 0;
  }

  > div {
    margin-top: 0.25rem;
    justify-content: flex-start;
  }
`;

/**
 * Baked noise-gradient background. Pure CSS radial layers (painted once,
 * cached by the compositor) — scattered impact points over near-black, like
 * particles settling after hitting the ground. GrainOverlay adds the texture.
 */
const BackgroundImage = styled.div`
  position: fixed;
  inset: 0;
  z-index: 0;
  background-color: ${(props) => props.theme.background};
  background-image: ${(props) =>
    props.theme.background === "#fff"
      ? `radial-gradient(60vmax 46vmax at 16% -12%, rgba(79, 77, 193, 0.07), transparent 60%),
         radial-gradient(50vmax 40vmax at 92% 108%, rgba(144, 116, 242, 0.05), transparent 60%)`
      : `url('/speckle.png'),
         radial-gradient(64vmax 48vmax at 14% -14%, rgba(79, 77, 193, 0.13), transparent 58%),
         radial-gradient(56vmax 44vmax at 90% 112%, rgba(70, 48, 140, 0.17), transparent 58%),
         radial-gradient(80vmax 55vmax at 50% 120%, rgba(20, 14, 42, 0.5), transparent 70%)`};
  background-repeat: ${(props) =>
    props.theme.background === "#fff" ? "no-repeat, no-repeat" : "repeat, no-repeat, no-repeat, no-repeat"};
  background-size: ${(props) =>
    props.theme.background === "#fff" ? "auto, auto" : "320px 320px, auto, auto, auto"};
  transform: translateZ(0);
`;

/**
 * Experimental hero banner treatment (see gist.so-style reference) — an inset,
 * rounded background image that frames the nav + hero without spanning full
 * bleed. Currently at 5% opacity for a look-and-feel test with bubble.jpg;
 * swap the url or opacity once we land on a direction.
 */
const HeroImageFrame = styled.div<{ $visible: boolean }>`
  /* Absolute (not fixed) so it scrolls away with the hero it frames, instead
     of staying pinned to the viewport after the hero content scrolls past */
  position: absolute;
  top: 12px;
  left: 12px;
  right: 12px;
  height: min(86vh, 760px);
  z-index: 1;
  border-radius: 28px;
  overflow: hidden;
  background-image: url('/images/train.jpg');
  background-size: cover;
  background-position: center;
  /* Ties to the same signal that docks the skull into the navbar, so the
     frame doesn't sit there pinned once the hero it's framing has scrolled away */
  opacity: ${(props) => (props.$visible ? 0.05 : 0)};
  transition: opacity 0.5s ease;
  pointer-events: none;

  @media (max-width: 650px) {
    top: 8px;
    left: 8px;
    right: 8px;
    height: min(70vh, 560px);
    border-radius: 20px;
  }
`;

/** Cursor-following glow layer (moved with transforms only — never repaints) */
const GlowOrb = styled.div`
  position: fixed;
  top: 0;
  left: 0;
  width: 760px;
  height: 760px;
  z-index: 0;
  border-radius: 50%;
  pointer-events: none;
  opacity: 0;
  transition: opacity 1s ease;
  will-change: transform;
  background: radial-gradient(
    circle,
    rgba(144, 116, 242, 0.075) 0%,
    rgba(79, 77, 193, 0.04) 35%,
    transparent 68%
  );
  transform: translate3d(-50%, -50%, 0);

  @media (hover: none) {
    display: none;
  }
`;

/** Wraps the page content so the intro can zoom the whole page outward */
const ZoomStage = styled.div`
  position: relative;
  transform-origin: 0 0;
`;

const IntroOverlay = styled.div`
  position: fixed;
  inset: 0;
  z-index: 2000;
  display: flex;
  align-items: center;
  justify-content: center;
  pointer-events: none;
`;

/* The veil paints BEFORE hydration (useTheme still holds its dark default),
   so light mode must come from the media query, not the theme prop */
const IntroVeil = styled.div`
  position: absolute;
  inset: 0;
  background: ${(props) => props.theme.background};
  display: flex;
  align-items: center;
  justify-content: center;

  @media (prefers-color-scheme: light) {
    background: #fff;
  }
`;

/* Sized/positioned to exactly match the page skull at the zoom's start frame */
const IntroSkull = styled.div`
  width: clamp(180px, 32vmin, 300px);
  filter: ${(props) => (props.theme.background === "#fff" ? "invert(1)" : "none")};

  @media (prefers-color-scheme: light) {
    filter: invert(1);
  }

  img {
    width: 100%;
    height: auto;
  }
`;

// Full-screen section
const Section = styled.section`
  min-height: 100vh;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 2rem 1rem;
  padding-bottom: 15vh;
  position: relative;
  z-index: 1;

  @media (max-width: 768px) {
    padding: 1.5rem 1rem;
    padding-bottom: 10vh;
  }
`;

const SectionContent = styled.div`
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

// Hero section styles
const HeroContainer = styled.div`
  display: flex;
  flex-direction: column;
  width: 100%;
`;

const HeaderContainer = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 1rem;
  flex: 1;
`;

const TitleRow = styled.div`
  display: flex;
  align-items: center;
`;

const LogoWrapper = styled.div`
  width: clamp(56px, 7.5vw, 104px);
  height: clamp(56px, 7.5vw, 104px);
  flex-shrink: 0;
  /* optically center against the wordmark now that the row is top-aligned */
  margin-top: clamp(0px, 1vw, 12px);
  margin-right: clamp(4px, 2vw, 28px);
  /* crossfade with the navbar-docked skull while scrolling past */
  transition: opacity 0.3s cubic-bezier(0.16, 1, 0.3, 1);
  filter: ${(props) => (props.theme.background === "#fff" ? "invert(1)" : "none")};

  img {
    width: 100%;
    height: 100%;
  }

  @media (max-width: 400px) {
    margin-right: 2px;
    width: 44px;
    height: 44px;
  }
`;

/* Note: no BLED/SCAN glitch animation here — the intro's bar-reveal slices are
   measured from the rendered glyphs, so the metrics must stay constant. */
const NevuloTitle = styled.h1`
  display: block;
  position: relative;
  color: ${(props) => props.theme.contrast};
  font-family: var(--font-display);
  font-weight: 400;
  line-height: 1;
  font-size: clamp(44px, 8.5vw, 124px);
  text-wrap: nowrap;
  margin-bottom: 0px;
  margin-top: 0px;
  letter-spacing: -0.03em;
`;

const titleGradient = (props: { theme: { background: string } }) =>
  props.theme.background === "#fff"
    ? "linear-gradient(180deg, #14121f 45%, #4a4470 100%)"
    : "linear-gradient(180deg, #ffffff 50%, #b9b0e0 100%)";

const TitleBase = styled.span`
  background: ${titleGradient};
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
`;

/** One horizontal bar-row of the wordmark, revealed by animating its clip */
const TitleSlice = styled.span`
  position: absolute;
  inset: 0;
  pointer-events: none;
  will-change: clip-path;
  background: ${titleGradient};
  -webkit-background-clip: text;
  background-clip: text;
  -webkit-text-fill-color: transparent;
`;

// Section header styles
const SectionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 1.5rem;
  flex-wrap: wrap;
  gap: 1rem;
`;

const SectionTitle = styled.h2`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 0.25rem;
  margin: 2rem 0 0 0;
`;

const SectionTitlePrimary = styled.span`
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(16px, 2.5vw, 24px);
  color: ${(props) => props.theme.contrast};
  letter-spacing: -0.5px;
  opacity: 0.6;
  font-variation-settings: "BLED" 0, "SCAN" 0;
`;

const SectionTitleSecondary = styled.span`
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(32px, 5vw, 48px);
  color: ${(props) => props.theme.contrast};
  letter-spacing: -1px;
  font-variation-settings: "BLED" 0, "SCAN" 0;
`;

const ViewAllLink = styled(Link)`
  font-family: var(--font-mono);
  font-size: 13px;
  color: ${(props) => props.theme.contrast};
  text-decoration: none;
  opacity: 0.7;
  transition: opacity 0.2s ease;
  white-space: nowrap;

  &:hover {
    opacity: 1;
  }
`;

// Learn section styles
const LearnSectionContent = styled.div`
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.25rem;
`;

const LearnSectionHeader = styled.div`
  display: flex;
  justify-content: space-between;
  align-items: flex-end;
  padding: 0 24px;
  margin-bottom: 0.5rem;

  @media (max-width: 900px) {
    padding: 0 16px;
  }
`;

const LearnTitle = styled.h2`
  margin: 0;
  font-size: 80px;
  font-weight: 900;
  color: ${(props) => props.theme.contrast};
  font-family: 'Protest Revolution', cursive;
  letter-spacing: 2px;
  transform: rotate(-3deg);
  line-height: 1;

  @media (max-width: 768px) {
    font-size: 56px;
  }
`;

const SkeletonBentoGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  grid-auto-rows: 200px;
  gap: 16px;
  padding: 0 24px;
  contain: layout style;

  @media (max-width: 1200px) {
    grid-template-columns: repeat(4, 1fr);
    grid-auto-rows: 180px;
  }

  @media (max-width: 900px) {
    grid-template-columns: repeat(2, 1fr);
    grid-auto-rows: 180px;
    gap: 14px;
    padding: 0 16px;
  }

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
    grid-auto-rows: auto;
    gap: 16px;
  }
`;

const SkeletonBentoCard = styled(LoadingBox)<{ $cols: number; $rows: number }>`
  grid-column: span ${(p) => p.$cols};
  grid-row: span ${(p) => p.$rows};

  @media (max-width: 900px) {
    grid-column: span ${(p) => Math.min(p.$cols, 2)};
  }

  @media (max-width: 600px) {
    grid-column: span 1 !important;
    grid-row: span 1 !important;
    min-height: 200px;
  }
`;

const ProjectsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
  width: 100%;
`;

// ============================================
// SOFTWARE SECTION STYLES
// ============================================

const SoftwareSectionContent = styled.div`
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
`;

const SoftwareGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  grid-template-rows: auto auto;
  gap: 1.25rem;

  @media (max-width: 900px) {
    grid-template-columns: repeat(2, 1fr);
  }

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const SoftwareCardScanlines = styled.div`
  position: absolute;
  inset: 0;
  background: repeating-linear-gradient(
    0deg,
    transparent,
    transparent 2px,
    rgba(0, 0, 0, 0.03) 2px,
    rgba(0, 0, 0, 0.03) 4px
  );
  pointer-events: none;
  opacity: 0.5;
  border-radius: inherit;
`;

const SoftwareCard = styled.a<{ $size: "featured" | "medium" | "small" | "hero"; $accent: string; $comingSoon?: boolean; $hasBanner?: boolean; $isHero?: boolean; $heroBanner?: string }>`
  position: relative;
  display: flex;
  flex-direction: column;
  padding: ${(props) => props.$isHero ? "0" : props.$hasBanner ? "0" : "1.5rem"};
  border-radius: 16px;
  background: ${(props) => props.$isHero && props.$heroBanner
    ? `linear-gradient(135deg, rgba(20, 15, 35, 0.85) 0%, rgba(30, 25, 50, 0.7) 100%)`
    : isLight(props.theme)
      ? `linear-gradient(135deg, #fbfaff 0%, #f2f0fa 100%)`
      : `linear-gradient(135deg, rgba(20, 15, 35, 0.9) 0%, rgba(30, 25, 50, 0.8) 100%)`};
  backdrop-filter: blur(12px);
  -webkit-backdrop-filter: blur(12px);
  border: 1px solid ${(props) => props.$accent}30;
  text-decoration: none;
  color: ${(props) => props.theme.contrast};
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1);
  cursor: ${(props) => (props.$comingSoon ? "default" : "pointer")};

  ${(props) => props.$isHero && props.$heroBanner && `
    &::after {
      content: '';
      position: absolute;
      inset: 0;
      background-image: url(${props.$heroBanner});
      background-size: cover;
      background-position: center;
      z-index: 0;
      opacity: 0.4;
    }
  `}

  ${(props) => {
    if (props.$size === "hero") {
      return `
        grid-column: span 2;
        grid-row: span 1;
        min-height: 200px;
      `;
    }
    if (props.$size === "featured") {
      return `
        grid-column: span 2;
        grid-row: span 2;
        min-height: 320px;
      `;
    }
    if (props.$size === "medium") {
      return `
        grid-column: span 1;
        grid-row: span 1;
        min-height: 200px;
      `;
    }
    return `
      grid-column: span 1;
      grid-row: span 1;
      min-height: 160px;
    `;
  }}

  ${(props) =>
    props.$comingSoon &&
    `
    opacity: 0.7;
    border-style: dashed;
  `}

  &:hover {
    border-color: ${(props) => props.$accent}60;
    box-shadow: ${(props) =>
      props.$comingSoon
        ? "none"
        : `0 20px 40px rgba(0, 0, 0, 0.3), 0 0 60px ${props.$accent}15`};
  }

  &::before {
    content: '';
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 1px;
    background: linear-gradient(90deg, transparent, ${(props) => props.$accent}50, transparent);
    z-index: 2;
  }

  @media (max-width: 900px) {
    ${(props) => (props.$size === "featured" || props.$size === "hero") && `
      grid-column: span 2;
      grid-row: span 1;
      min-height: 240px;
    `}
  }

  @media (max-width: 600px) {
    grid-column: span 1 !important;
    min-height: auto;
    padding: ${(props) => props.$isHero ? "0" : props.$hasBanner ? "0" : "1rem"};
  }
`;

const SoftwareCardBanner = styled.div<{ $src: string }>`
  position: relative;
  width: 100%;
  height: 140px;
  background-image: url(${(props) => props.$src});
  background-size: cover;
  background-position: center;
  flex-shrink: 0;

  &::after {
    content: '';
    position: absolute;
    inset: 0;
    background: ${(props) => isLight(props.theme)
      ? "linear-gradient(to bottom, transparent 30%, #f2f0fa 100%)"
      : "linear-gradient(to bottom, transparent 30%, rgba(20, 15, 35, 0.95) 100%)"};
  }
`;

const SoftwareCardContentWithBanner = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  padding: 1rem 1.25rem 1.25rem;
  margin-top: -2rem;
  flex: 1;
`;

const SoftwareHeroContent = styled.div`
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  padding: 1.5rem 2rem;
  flex: 1;
`;

const SoftwareHeroTitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
  margin-bottom: 0.5rem;
`;

const SoftwareHeroIcon = styled.div`
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  border-radius: 10px;
  overflow: hidden;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.3);

  @media (max-width: 600px) {
    width: 40px;
    height: 40px;
  }
`;

const SoftwareHeroTitle = styled.h3`
  font-family: var(--font-sans);
  font-size: 1.75rem;
  font-weight: 800;
  color: ${(props) => props.theme.contrast};
  margin: 0;
  letter-spacing: -0.5px;
  text-shadow: 0 2px 8px rgba(0, 0, 0, 0.5);

  @media (max-width: 600px) {
    font-size: 1.5rem;
  }
`;

const SoftwareHeroDesc = styled.p`
  font-family: var(--font-sans);
  font-size: 1rem;
  color: ${(props) => props.theme.contrast}cc;
  margin: 0;
  line-height: 1.5;
  flex: 1;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.4);
  max-width: 80%;

  @media (max-width: 600px) {
    font-size: 0.875rem;
    max-width: 100%;
  }
`;

const SoftwarePlatformBadge = styled.span`
  display: inline-flex;
  padding: 2px 6px;
  font-family: var(--font-mono);
  font-size: 9px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.3px;
  border-radius: 3px;
  background: ${(props) => isLight(props.theme) ? "rgba(0, 0, 0, 0.05)" : "rgba(255, 255, 255, 0.08)"};
  color: ${(props) => isLight(props.theme) ? "rgba(0, 0, 0, 0.55)" : "rgba(255, 255, 255, 0.6)"};
  border: 1px solid ${(props) => isLight(props.theme) ? "rgba(0, 0, 0, 0.08)" : "rgba(255, 255, 255, 0.1)"};
`;

const SoftwareCardGlow = styled.div<{ $color: string }>`
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: radial-gradient(circle at center, ${(props) => props.$color}08 0%, transparent 50%);
  pointer-events: none;
  z-index: 1;
`;

const SoftwareCardContent = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  height: 100%;
`;

const SoftwareIcon = styled.div<{ $color: string }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 14px;
  color: ${(props) => props.$color};
  margin-bottom: 1.25rem;
  overflow: hidden;
`;

const SoftwareBadgeRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.625rem;
  flex-wrap: wrap;
`;

const SoftwareTitleRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.5rem;
  flex-wrap: wrap;
`;

const SoftwareBadge = styled.span<{ $color: string }>`
  display: inline-flex;
  align-items: center;
  padding: 2px 7px;
  font-family: var(--font-mono);
  font-size: 10px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: 0.4px;
  border-radius: 7px;
  background: ${(props) => props.$color}15;
  color: ${(props) => props.$color};
  border: 1px solid ${(props) => props.$color}30;
  flex-shrink: 0;
`;

const SoftwareStatus = styled.span<{ $status: "active" | "soon" | "beta" }>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  font-family: var(--font-mono);
  font-size: 9px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 0.5px;
  border-radius: 4px;
  background: ${(props) =>
    props.$status === "active"
      ? "rgba(34, 197, 94, 0.15)"
      : props.$status === "beta"
        ? "rgba(234, 179, 8, 0.15)"
        : isLight(props.theme) ? "rgba(0, 0, 0, 0.04)" : "rgba(255, 255, 255, 0.05)"};
  color: ${(props) =>
    props.$status === "active"
      ? "#22c55e"
      : props.$status === "beta"
        ? "#eab308"
        : isLight(props.theme) ? "rgba(0, 0, 0, 0.5)" : "rgba(255, 255, 255, 0.5)"};
  border: 1px solid ${(props) =>
    props.$status === "active"
      ? "rgba(34, 197, 94, 0.3)"
      : props.$status === "beta"
        ? "rgba(234, 179, 8, 0.3)"
        : isLight(props.theme) ? "rgba(0, 0, 0, 0.08)" : "rgba(255, 255, 255, 0.1)"};

  &::before {
    content: '';
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
    ${(props) => props.$status === "active" && `
      animation: statusPulse 2s ease-in-out infinite;
    `}
  }

  @keyframes statusPulse {
    0%, 100% { opacity: 1; }
    50% { opacity: 0.4; }
  }
`;

const SoftwareTitle = styled.h3`
  font-family: var(--font-sans);
  font-size: 1.25rem;
  font-weight: 700;
  color: ${(props) => props.theme.contrast};
  margin: 0;
  letter-spacing: -0.5px;
`;

const SoftwareDesc = styled.p`
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  color: ${(props) => props.theme.contrast}70;
  margin: 0;
  line-height: 1.5;
  flex: 1;
`;

const SoftwareStats = styled.div`
  display: flex;
  gap: 1.5rem;
  margin-top: auto;
  padding-top: 1rem;
  border-top: 1px solid ${(props) => isLight(props.theme) ? "rgba(0, 0, 0, 0.06)" : "rgba(255, 255, 255, 0.05)"};
`;

const SoftwareStat = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;

  span {
    font-family: var(--font-mono);
    font-size: 1.25rem;
    font-weight: 700;
    color: ${(props) => props.theme.contrast};
  }

  label {
    font-family: var(--font-mono);
    font-size: 0.625rem;
    text-transform: uppercase;
    letter-spacing: 0.5px;
    color: ${(props) => props.theme.contrast}50;
  }
`;

const SoftwareCardSkeleton = styled(LoadingBox)<{ $size: "featured" | "medium" | "small" }>`
  ${(props) => {
    if (props.$size === "featured") {
      return `
        grid-column: span 2;
        grid-row: span 2;
        min-height: 320px;
      `;
    }
    if (props.$size === "medium") {
      return `
        min-height: 200px;
      `;
    }
    return `
      min-height: 160px;
    `;
  }}

  @media (max-width: 900px) {
    ${(props) => props.$size === "featured" && `
      grid-column: span 2;
      grid-row: span 1;
      min-height: 240px;
    `}
  }

  @media (max-width: 600px) {
    grid-column: span 1 !important;
    min-height: auto;
    height: 140px;
  }
`;

// ============================================
// WORK SECTION STYLES
// ============================================

const WorkSectionContent = styled.div`
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
`;

const WorkGrid = styled.div`
  display: grid;
  grid-template-columns: 1.5fr 1fr;
  gap: 1rem;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
  }
`;

const WorkSideCards = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const WorkCardSkeleton = styled(LoadingBox)<{ $featured?: boolean; $small?: boolean }>`
  min-height: ${(props) => (props.$featured ? "320px" : props.$small ? "120px" : "184px")};
  ${(props) => props.$small && "flex: 0 0 auto;"}

  @media (max-width: 900px) {
    min-height: ${(props) => (props.$featured ? "240px" : props.$small ? "100px" : "150px")};
  }
`;

const WorkCTACard = styled(Link)`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 1.25rem;
  border-radius: 14px;
  background: transparent;
  border: 1px dashed rgba(144, 116, 242, 0.3);
  text-decoration: none;
  color: ${(props) => props.theme.contrast};
  transition: all 0.25s ease;
  min-height: 80px;

  &:hover {
    background: rgba(144, 116, 242, 0.05);
    border-color: rgba(144, 116, 242, 0.5);
    border-style: solid;
  }
`;

const WorkCTAContent = styled.div`
  display: flex;
  align-items: center;
  gap: 0.75rem;
`;

const WorkCTAIcon = styled.div`
  color: rgba(144, 116, 242, 0.6);
`;

const WorkCTAText = styled.span`
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1px;
  color: rgba(144, 116, 242, 0.8);
`;

const WorkCTAArrow = styled.span`
  font-size: 1.25rem;
  color: rgba(144, 116, 242, 0.6);
  transition: transform 0.2s ease;

  ${WorkCTACard}:hover & {
    transform: translateX(4px);
  }
`;

// ============================================
// CONSULTANCY SECTION STYLES
// ============================================

const ConsultancySectionContent = styled.div`
  width: 100%;
  max-width: 1100px;
  margin: 0 auto;
  display: flex;
  flex-direction: column;
  gap: 1.5rem;
`;

const ConsultancyGrid = styled.div`
  display: grid;
  grid-template-columns: 1fr 1.2fr;
  gap: 2.5rem;
  align-items: start;

  @media (max-width: 900px) {
    grid-template-columns: 1fr;
    gap: 1.5rem;
  }
`;

const ConsultancyPitch = styled.div`
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const ConsultancyHook = styled.p`
  font-family: var(--font-serif-display);
  font-style: italic;
  font-size: clamp(1.35rem, 2.8vw, 1.75rem);
  line-height: 1.35;
  color: ${(props) => props.theme.contrast};
  margin: 0;
`;

const ConsultancyText = styled.p`
  font-family: var(--font-sans);
  font-size: 0.9375rem;
  line-height: 1.7;
  color: ${(props) => props.theme.contrast}75;
  margin: 0;
`;

const ConsultancyTerms = styled(Link)`
  font-family: var(--font-mono);
  font-size: 0.75rem;
  color: ${(props) => props.theme.contrast}45;
  text-decoration: underline;
  text-underline-offset: 3px;
  width: fit-content;
  transition: color 0.2s ease;

  &:hover {
    color: #9074f2;
  }
`;

// Support section styles
const SupportSectionContent = styled.div`
  width: 100%;
  text-align: center;
`;

const SupportHeader = styled.div`
  margin-bottom: 2rem;
`;

const SupportTitle = styled.h2`
  font-family: var(--font-display);
  font-size: clamp(32px, 5vw, 48px);
  font-weight: 400;
  color: ${(props) => props.theme.contrast};
  margin: 0 0 0.5rem 0;
  letter-spacing: -1px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 16px;
  white-space: nowrap;

  @media (max-width: 500px) {
    flex-direction: column;
    gap: 8px;
  }
`;

const SupportNevuloGroup = styled.span`
  display: flex;
  align-items: center;
  gap: 16px;
`;

const SupportLogo = styled.img`
  width: 48px;
  height: 48px;
  flex-shrink: 0;
  filter: ${(props) => (props.theme.background === "#fff" ? "invert(1)" : "none")};
`;

const SupportSubtitle = styled.p`
  font-family: var(--font-sans);
  font-size: 1rem;
  color: ${(props) => props.theme.contrast}70;
  margin: 0;
`;

const SupportTiers = styled.div`
  display: flex;
  justify-content: center;
`;

const SupportTierCard = styled(Link)<{ $featured?: boolean }>`
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 2rem;
  border-radius: 20px;
  background: ${(props) =>
    props.$featured
      ? "linear-gradient(135deg, rgba(144, 116, 242, 0.15) 0%, rgba(99, 102, 241, 0.1) 100%)"
      : "rgba(255, 255, 255, 0.03)"};
  border: 1px solid ${(props) =>
    props.$featured ? "rgba(144, 116, 242, 0.4)" : "rgba(255, 255, 255, 0.1)"};
  text-decoration: none;
  width: 100%;
  max-width: 360px;
  transition: box-shadow 0.3s ease;

  &:hover {
    box-shadow: 0 20px 40px rgba(144, 116, 242, 0.2);
  }
`;

const TierPrice = styled.div`
  font-family: var(--font-sans);
  font-size: 2.5rem;
  font-weight: 700;
  color: ${(props) => props.theme.contrast};
  margin-bottom: 1.5rem;

  span {
    font-size: 1rem;
    font-weight: 400;
    opacity: 0.6;
  }
`;

const TierPerks = styled.ul`
  list-style: none;
  padding: 0;
  margin: 0 0 1.5rem 0;
  text-align: left;
  width: 100%;
`;

const TierPerk = styled.li`
  font-family: var(--font-sans);
  font-size: 0.875rem;
  color: ${(props) => props.theme.contrast}90;
  padding: 0.5rem 0;
  padding-left: 1.5rem;
  position: relative;

  &::before {
    content: "\u2713";
    position: absolute;
    left: 0;
    color: #10b981;
    font-weight: 600;
  }
`;

const TierCTA = styled.span`
  font-family: var(--font-mono);
  font-size: 0.875rem;
  font-weight: 600;
  color: #9074f2;
  text-transform: uppercase;
  letter-spacing: 1px;
`;
