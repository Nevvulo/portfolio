"use client";

import { m } from "framer-motion";
import { ChevronLeft } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import styled, { css, keyframes } from "styled-components";
import { SupporterBadges } from "@/components/badges/supporter-badges";
import { NevuloLockup } from "@/components/brand/NevuloLockup";
import { SkullMark } from "@/components/brand/SkullMark";
import { Magnetize } from "@/components/effects/Magnetize";
import { FadeUpGroup } from "@/components/motion/FadeUp";
import { Button } from "@/components/ui/Button";
import { glassRim } from "@/components/ui/glass-rim";
import { DUR, EASE_ARRAY, STAGGER } from "@/constants/motion";
import { ROUTES } from "@/constants/routes";
import { SignedIn, SignedOut, SignInButton, UserButton } from "@/src/lib/auth";

export type SiteNavProps = {
  variant: "home" | "page";
  /** page: a "← back" ghost pill before the lockup */
  backRoute?: string;
  /** home: hides the docked skull while the hero skull is on screen */
  heroMarkVisible?: boolean;
  /** home: pointer-events none while the intro plays */
  introRunning?: boolean;
  /** home: data-ripple on the links/login, data-nav-glass on the idle pill */
  rippleTargets?: boolean;
};

const NAV_ITEMS = [
  { label: "info", href: ROUTES.INFO, match: [ROUTES.INFO] },
  { label: "explore", href: ROUTES.BLOG.ROOT, match: [ROUTES.BLOG.ROOT, "/learn"] },
  { label: "work", href: ROUTES.WORK.ROOT, match: [ROUTES.WORK.ROOT] },
  { label: "donate", href: "/support", match: ["/support"] },
] as const;

/** The glass pill snaps toward the hovered link and settles softly: Apple's
 *  ease-out over 210ms, so it lands almost as the cursor does */
const NAV_GLASS_TRANSITION = { duration: 0.21, ease: EASE_ARRAY.glide };

/** Only one SiteNav renders per page, so the mobile menu can own a fixed id
 *  (a useId here could drift between server and client and break hydration) */
const MENU_ID = "site-nav-menu";

/** How far the links slide right to make room for the docked skull */
const DOCK_SHIFT_PX = 38;

const isActive = (pathname: string, prefixes: readonly string[]) =>
  prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));

type MenuState = "closed" | "open" | "closing";

/**
 * The site navigation (spec §7.3), extracted from the homepage's TopNavBar:
 * the NavInner column, the liquid-glass `layoutId="nav-glass"` pill that
 * morphs to the hovered link, the docked skull (home) or lockup (page),
 * auth, and the mobile "menu" panel. Fixed, outside any zoom stage; it never
 * re-animates on client navigation.
 */
export function SiteNav({
  variant,
  backRoute,
  heroMarkVisible = true,
  introRunning = false,
  rippleTargets = false,
}: SiteNavProps) {
  const pathname = usePathname() ?? "";
  const [hoveredNav, setHoveredNav] = useState<string | null>(null);
  const [menu, setMenu] = useState<MenuState>("closed");
  const menuWrapperRef = useRef<HTMLDivElement>(null);
  const menuButtonRef = useRef<HTMLButtonElement>(null);

  const isHome = variant === "home";
  const docked = isHome && !heroMarkVisible;
  const pageScrolled = usePageScrolled(!isHome);
  const scrolled = isHome ? docked : pageScrolled;
  const ripple = rippleTargets ? { "data-ripple": "plain" } : undefined;

  const closeMenu = useCallback(() => {
    setMenu((state) => (state === "open" ? "closing" : state));
  }, []);

  // The panel plays its exit, then unmounts
  useEffect(() => {
    if (menu !== "closing") return;
    const timer = window.setTimeout(() => setMenu("closed"), DUR.exit);
    return () => window.clearTimeout(timer);
  }, [menu]);

  // Close on route change
  // biome-ignore lint/correctness/useExhaustiveDependencies: pathname is the trigger
  useEffect(() => {
    setMenu("closed");
  }, [pathname]);

  // Close on an outside tap or Escape
  useEffect(() => {
    if (menu !== "open") return;
    const onPointerDown = (event: PointerEvent) => {
      if (menuWrapperRef.current && !menuWrapperRef.current.contains(event.target as Node)) {
        closeMenu();
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        closeMenu();
        menuButtonRef.current?.focus();
      }
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [menu, closeMenu]);

  return (
    <TopNavBar aria-label="Main" data-site-nav="" $scrolled={scrolled} $inert={introRunning}>
      {/* Mobile: the hamburger opens a small panel */}
      <MobileMenuWrapper ref={menuWrapperRef}>
        <MenuButton
          ref={menuButtonRef}
          type="button"
          onClick={() => setMenu((state) => (state === "open" ? "closing" : "open"))}
          aria-label="Toggle menu"
          aria-expanded={menu === "open"}
          aria-controls={MENU_ID}
          {...ripple}
        >
          <Burger aria-hidden="true">
            <i />
            <i />
            <i />
          </Burger>
        </MenuButton>
        {backRoute && (
          <MobileBackButton href={backRoute} aria-label="back">
            <ChevronLeft size={20} strokeWidth={2.2} aria-hidden="true" />
          </MobileBackButton>
        )}
        {menu !== "closed" && (
          <MobileMenu id={MENU_ID} data-state={menu}>
            <MobileLinks forwardedAs="ul" immediate size="sm" stagger={STAGGER.tight}>
              {NAV_ITEMS.map((item) => (
                <li key={item.label}>
                  <MobileNavLink
                    href={item.href}
                    aria-current={isActive(pathname, item.match) ? "page" : undefined}
                    onClick={closeMenu}
                  >
                    {item.label}
                  </MobileNavLink>
                </li>
              ))}
            </MobileLinks>
            <SignedIn>
              <MobileMenuSeparator />
              <MobileBadgesSection>
                <SupporterBadges direction="column" showLabels size="small" />
              </MobileBadgesSection>
            </SignedIn>
          </MobileMenu>
        )}
      </MobileMenuWrapper>

      {/* Desktop: left-aligned to the page column */}
      <NavInner $variant={variant}>
        {isHome ? (
          <NavSkullSlot $visible={docked} aria-hidden={!docked}>
            <SkullMark size={26} />
          </NavSkullSlot>
        ) : (
          <PageMark>
            {backRoute && (
              <DesktopBack
                variant="ghost"
                size="sm"
                href={backRoute}
                sparkle={false}
                aria-label="back"
              >
                <span aria-hidden="true">←</span>
                <BackLabel aria-hidden="true">back</BackLabel>
              </DesktopBack>
            )}
            <NevuloLockup size={16} href="/" />
          </PageMark>
        )}
        <DesktopNavLinks $shifted={docked} onMouseLeave={() => setHoveredNav(null)}>
          {hoveredNav === null && (
            <NavGlass
              layoutId="nav-glass"
              transition={NAV_GLASS_TRANSITION}
              style={{ borderRadius: 999 }}
              {...(rippleTargets ? { "data-nav-glass": "" } : undefined)}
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
                <NavLink
                  href={item.href}
                  aria-current={isActive(pathname, item.match) ? "page" : undefined}
                  {...ripple}
                >
                  {item.label}
                </NavLink>
              </NavItem>
            </Magnetize>
          ))}
        </DesktopNavLinks>
      </NavInner>

      {/* Auth — always visible */}
      <AuthContainer>
        <SignedOut prePaint>
          <SignInButton mode="modal">
            <LoginButton type="button" {...ripple}>
              log in
            </LoginButton>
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
              <UserButton.Link href="/account" label="My Account" labelIcon={<AccountIcon />} />
            </UserButton.MenuItems>
          </UserButton>
        </SignedIn>
      </AuthContainer>
    </TopNavBar>
  );
}

/**
 * Page variant: true once the page has scrolled past the top. A sentinel at
 * the top of the document is watched by an IntersectionObserver — no scroll
 * listener writes styles.
 */
function usePageScrolled(enabled: boolean): boolean {
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    if (!enabled || typeof IntersectionObserver === "undefined") return;
    const sentinel = document.createElement("span");
    sentinel.setAttribute("aria-hidden", "true");
    sentinel.dataset.navSentinel = "";
    Object.assign(sentinel.style, {
      position: "absolute",
      top: "0",
      left: "0",
      width: "1px",
      height: "24px",
      pointerEvents: "none",
    });
    document.body.appendChild(sentinel);
    const observer = new IntersectionObserver((entries) => {
      const entry = entries[entries.length - 1];
      setScrolled(entry ? !entry.isIntersecting : false);
    });
    observer.observe(sentinel);
    return () => {
      observer.disconnect();
      sentinel.remove();
    };
  }, [enabled]);

  return enabled && scrolled;
}

// Simple account icon for UserButton menu
const AccountIcon = () => (
  <svg
    aria-hidden="true"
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

// ---------------------------------------------------------------------------
// Bar
// ---------------------------------------------------------------------------

/** The scroll-edge scrim builds with scroll (opacity only) */
const navEdge = keyframes`
  from {
    opacity: 0;
  }
  to {
    opacity: 1;
  }
`;

const TopNavBar = styled.nav<{ $scrolled: boolean; $inert: boolean }>`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 999;
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 56px;
  padding: 12px calc(var(--gutter) + env(safe-area-inset-right, 0px)) 12px
    calc(var(--gutter) + env(safe-area-inset-left, 0px));
  padding-top: calc(12px + env(safe-area-inset-top, 0px));
  background: transparent;
  pointer-events: ${(p) => (p.$inert ? "none" : "auto")};
  transition:
    translate 600ms var(--ease-silk),
    opacity 400ms var(--ease-silk);

  /* the homepage consultancy stage takes the whole frame: the nav slides up
     and away, and comes straight back for keyboard focus */
  html[data-home-stage="consultancy"] &:not(:focus-within) {
    translate: 0 calc(-100% - 16px);
    opacity: 0;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: opacity 200ms linear;

    html[data-home-stage="consultancy"] &:not(:focus-within) {
      translate: none;
    }
  }

  /* Soft field-tinted scrim so scrolled content dissolves under the links
     rather than hitting a bar. Colour alone does the dissolve (no backdrop
     blur: a single masked blur smears text into a half-blurred seam). Where
     scroll timelines exist it builds with the first ~180px of scroll;
     elsewhere the opacity toggle (compositor-only) is the fallback. */
  &::before {
    content: "";
    position: absolute;
    inset: 0;
    height: 160%;
    background: var(--scrim-nav);
    mask-image: linear-gradient(to bottom, black 0%, black 60%, transparent 100%);
    -webkit-mask-image: linear-gradient(to bottom, black 0%, black 60%, transparent 100%);
    opacity: ${(p) => (p.$scrolled ? 1 : 0)};
    transition: opacity 400ms var(--ease-silk);
    pointer-events: none;
    z-index: -1;
  }

  @supports (animation-timeline: scroll()) {
    &::before {
      animation: ${navEdge} linear both;
      /* after the shorthand, which resets it */
      animation-timeline: scroll(root block);
      animation-range: 16px 180px;
    }
  }
`;

/** Aligns the bar's contents with the page column (hero column on home) */
const NavInner = styled.div<{ $variant: "home" | "page" }>`
  position: relative;
  width: 100%;
  max-width: ${(p) => (p.$variant === "home" ? "var(--col-hero)" : "var(--col-wide)")};
  margin: 0 auto;
  display: flex;
  align-items: center;
  justify-content: flex-start;
  gap: ${(p) => (p.$variant === "page" ? "18px" : "0")};

  @media (max-width: 650px) {
    justify-content: center;
  }
`;

/** Docked skull (home) — appears when the hero skull scrolls out of view */
const NavSkullSlot = styled.div<{ $visible: boolean }>`
  position: absolute;
  top: 0;
  bottom: 0;
  left: 0;
  display: flex;
  align-items: center;
  opacity: ${(p) => (p.$visible ? 1 : 0)};
  translate: 0 ${(p) => (p.$visible ? "0" : "8px")};
  scale: ${(p) => (p.$visible ? 1 : 0.6)};
  transform-origin: left center;
  /* docks on a spring (overshoots ~1.5%, settles by ~530ms); undocks plainly */
  transition: ${(p) =>
    p.$visible
      ? "opacity 240ms var(--ease-silk), translate 530ms var(--spring-dock), scale 530ms var(--spring-dock)"
      : "opacity 160ms var(--ease-exit), translate 200ms var(--ease-exit), scale 200ms var(--ease-exit)"};
  pointer-events: none;

  @media (max-width: 650px) {
    display: none;
  }

  /* declared after the transitions above so it wins: fade in place */
  @media (prefers-reduced-motion: reduce) {
    translate: 0 0;
    scale: 1;
    transition: opacity 200ms linear;
  }
`;

const PageMark = styled.div`
  display: flex;
  flex: none;
  align-items: center;
  gap: 12px;
`;

/* below 650px the round glass button beside the menu takes over */
const DesktopBack = styled(Button)`
  @media (max-width: 650px) {
    display: none;
  }
`;

const BackLabel = styled.span`
  @media (max-width: 900px) {
    display: none;
  }
`;

const DesktopNavLinks = styled.div<{ $shifted: boolean }>`
  position: relative;
  display: flex;
  align-items: center;
  gap: 2px;
  padding: 4px;
  /* slides over to make room for the docked skull (transform-only), on the
     same spring as the skull; slides back plainly */
  translate: ${(p) => (p.$shifted ? `${DOCK_SHIFT_PX}px` : "0px")} 0;
  transition: ${(p) =>
    p.$shifted ? "translate 530ms var(--spring-dock)" : "translate 320ms var(--ease-silk)"};

  @media (max-width: 650px) {
    display: none;
  }

  @media (prefers-reduced-motion: reduce) {
    transition: none;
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
  /* fill and backdrop are tokens: in dark they match the hero's ghost pills
     (one glass language); light keeps the brighter white glass */
  background: var(--nav-glass-fill);
  border: 1px solid transparent;
  box-shadow: var(--nav-glass-shadow);
  backdrop-filter: var(--nav-glass-backdrop);
  -webkit-backdrop-filter: var(--nav-glass-backdrop);
  pointer-events: none;
  /* the idle pill fades in when the intro hands the nav over */
  transition: opacity 500ms var(--ease-silk);

  /* the same top-lit rim as the ghost pills; it rides the layoutId morph */
  &::before {
    ${glassRim}
  }

  @media (forced-colors: active) {
    border-color: CanvasText;
  }
`;

const NavLink = styled(Link)`
  position: relative;
  z-index: 1;
  display: block;
  padding: 9px 15px;
  border-radius: 999px;
  font-family: var(--font-sans);
  font-size: 15px;
  font-weight: 500;
  letter-spacing: -0.005em;
  line-height: 1;
  color: var(--ink-muted);
  text-decoration: none;
  transition: color var(--dur-micro) var(--ease-silk);

  &:hover,
  &[aria-current="page"] {
    color: var(--ink);
  }

  /* active route: a 4px rose dot centred 5px under the label */
  &[aria-current="page"]::after {
    content: "";
    position: absolute;
    left: 50%;
    bottom: 0;
    width: 4px;
    height: 4px;
    margin-left: -2px;
    border-radius: 50%;
    background: var(--rose-fill);
  }
`;

// ---------------------------------------------------------------------------
// Mobile menu
// ---------------------------------------------------------------------------

const MobileMenuWrapper = styled.div`
  position: absolute;
  left: calc(var(--gutter) + env(safe-area-inset-left, 0px));
  display: none;
  z-index: 10000;

  @media (max-width: 650px) {
    display: flex;
    align-items: center;
  }
`;

/* The three bars. Each uses the individual translate/rotate properties so
   the two halves of the morph can run on their own clocks: opening, the bars
   first close up onto the middle line, then swing out into the X with a
   little overshoot; closing plays it back (un-cross, then part). */
const Burger = styled.span`
  position: relative;
  display: block;
  flex-shrink: 0;
  width: 18px;
  height: 14px;

  i {
    position: absolute;
    left: 0;
    width: 100%;
    height: 2px;
    border-radius: 2px;
    background: linear-gradient(90deg, var(--rose) 0%, var(--lilac) 100%);
    transform-origin: 50% 50%;
    transition:
      rotate 220ms var(--ease-silk),
      translate 220ms var(--ease-silk) 160ms,
      width var(--dur-hover) var(--ease-silk),
      scale 160ms var(--ease-silk) 160ms,
      opacity 120ms linear 160ms;
  }

  i:nth-child(1) {
    top: 0;
  }

  i:nth-child(2) {
    top: 6px;
    transform-origin: 0 50%;
  }

  /* the short bottom bar gives the closed icon its character */
  i:nth-child(3) {
    top: 12px;
    width: 62%;
  }
`;

/** The round candy-glass button: the menu toggle and, on pages, back */
const roundGlass = css`
  position: relative;
  isolation: isolate;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  padding: 0;
  /* a blush of the candy pink over the nav glass */
  background:
    linear-gradient(
      135deg,
      color-mix(in srgb, var(--rose-fill) 24%, transparent) 0%,
      color-mix(in srgb, var(--lilac) 14%, transparent) 100%
    ),
    var(--nav-glass-fill);
  border: 1px solid transparent;
  border-radius: var(--r-pill);
  box-shadow: var(--nav-glass-shadow);
  backdrop-filter: var(--nav-glass-backdrop);
  -webkit-backdrop-filter: var(--nav-glass-backdrop);
  color: var(--ink);
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    scale var(--dur-press) var(--ease-silk),
    box-shadow var(--dur-hover) var(--ease-silk);

  /* liquid-glass rim, as on the nav pill */
  &::before {
    ${glassRim}
  }

  /* a warmer pink that washes in on hover and while open */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    z-index: -1;
    border-radius: inherit;
    background: linear-gradient(
      135deg,
      color-mix(in srgb, var(--rose-fill) 46%, transparent) 0%,
      color-mix(in srgb, var(--lilac) 30%, transparent) 100%
    );
    opacity: 0;
    transition: opacity var(--dur-hover) var(--ease-silk);
    pointer-events: none;
  }

`;

/** Back, beside the menu on narrow screens: the same glass, a chevron */
const MobileBackButton = styled(Link)`
  ${roundGlass}
  margin-left: 8px;
  text-decoration: none;

  @media (hover: hover) {
    &:hover::after {
      opacity: 0.55;
    }
  }

  &:active {
    scale: 0.96;
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 3px;
  }
`;

const MenuButton = styled.button`
  ${roundGlass}

  @media (hover: hover) {
    &:hover::after {
      opacity: 0.55;
    }

    /* the short bar reaches out to meet the others */
    &:hover ${Burger} i:nth-child(3) {
      width: 100%;
    }
  }

  &:active {
    scale: 0.96;
  }

  &[aria-expanded="true"] {
    box-shadow:
      var(--nav-glass-shadow),
      0 0 0 4px color-mix(in srgb, var(--glow-rose) 45%, transparent);

    &::after {
      opacity: 1;
    }

    /* opening: close up first, then cross */
    ${Burger} i {
      transition:
        translate 180ms var(--ease-silk),
        width 180ms var(--ease-silk),
        scale 140ms var(--ease-silk),
        opacity 100ms linear,
        rotate 380ms var(--ease-petal) 150ms;
    }

    ${Burger} i:nth-child(1) {
      translate: 0 6px;
      rotate: 45deg;
    }

    ${Burger} i:nth-child(2) {
      scale: 0 1;
      opacity: 0;
    }

    ${Burger} i:nth-child(3) {
      width: 100%;
      translate: 0 -6px;
      rotate: -45deg;
    }
  }

  @media (forced-colors: active) {
    border-color: ButtonText;

    ${Burger} i {
      background: ButtonText;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    &::after,
    ${Burger} i {
      transition: none !important;
    }
  }
`;

const menuIn = keyframes`
  from {
    opacity: 0;
    transform: translateY(-6px);
  }
  to {
    opacity: 1;
    transform: none;
  }
`;

const menuOut = keyframes`
  from {
    opacity: 1;
    transform: none;
  }
  to {
    opacity: 0;
    transform: translateY(-6px);
  }
`;

const MobileMenu = styled.div`
  position: absolute;
  top: calc(100% + 10px);
  left: 0;
  width: 248px;
  max-width: calc(100vw - 2 * var(--gutter));
  padding: 18px 22px;
  border-radius: var(--r-lg);
  /* the top layer: in dark a lifted plum glass a few levels above the cards,
     never darker than the field */
  background: var(--menu-fill);
  border: 1px solid transparent;
  box-shadow: var(--surface-shadow);
  backdrop-filter: blur(20px) saturate(1.5);
  -webkit-backdrop-filter: blur(20px) saturate(1.5);
  z-index: 10000;
  animation: ${menuIn} 320ms var(--ease-silk) both;

  /* liquid-glass rim, as on the nav pill */
  &::before {
    ${glassRim}
  }

  @media (forced-colors: active) {
    border-color: CanvasText;
  }

  &[data-state="closing"] {
    animation: ${menuOut} ${DUR.exit}ms var(--ease-exit) both;
    pointer-events: none;
  }

  @media (prefers-reduced-motion: reduce) {
    animation: none;

    &[data-state="closing"] {
      animation: none;
      opacity: 0;
    }
  }
`;

const MobileLinks = styled(FadeUpGroup)`
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

const MobileNavLink = styled(Link)`
  display: block;
  padding: 2px 0;
  font-family: var(--font-serif-display);
  font-variation-settings: var(--fr-title);
  font-size: 30px;
  font-weight: 380;
  letter-spacing: -0.02em;
  line-height: 1.15;
  color: var(--ink-muted);
  text-decoration: none;
  transition: color var(--dur-micro) var(--ease-silk);

  &:hover,
  &[aria-current="page"] {
    color: var(--ink);
  }
`;

const MobileMenuSeparator = styled.div`
  height: 1px;
  margin: 14px 0;
  background: var(--hairline);
`;

const MobileBadgesSection = styled.div`
  padding: 0 0 4px;

  > div {
    align-items: flex-start;
  }
`;

// ---------------------------------------------------------------------------
// Auth
// ---------------------------------------------------------------------------

const AuthContainer = styled.div`
  position: absolute;
  right: calc(var(--gutter) + env(safe-area-inset-right, 0px));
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
  position: relative;
  padding: 8px 2px;
  background: none;
  border: 0;
  border-radius: var(--r-sm);
  font-family: var(--font-sans);
  font-size: 14px;
  font-weight: 500;
  letter-spacing: -0.005em;
  line-height: 1;
  color: var(--ink-muted);
  cursor: pointer;
  transition: color var(--dur-micro) var(--ease-silk);

  /* rosewater underline sweep */
  &::after {
    content: "";
    position: absolute;
    left: 2px;
    right: 2px;
    bottom: 2px;
    height: 2px;
    border-radius: 2px;
    background: var(--grad-rosewater);
    transform: scaleX(0);
    transform-origin: left center;
    transition: transform var(--dur-hover) var(--ease-silk);
  }

  &:hover,
  &:focus-visible {
    color: var(--ink);
  }

  &:hover::after,
  &:focus-visible::after {
    transform: scaleX(1);
  }

  @media (prefers-reduced-motion: reduce) {
    &::after {
      transition: none;
    }
  }
`;
