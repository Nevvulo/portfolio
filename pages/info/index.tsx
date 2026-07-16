import {
  faGithub,
  faLinkedin,
  faMastodon,
  faReddit,
  faTwitch,
  faYoutube,
} from "@fortawesome/free-brands-svg-icons";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  BookOpen,
  Briefcase,
  ChevronLeft,
  ChevronRight,
  Download,
  Gamepad2,
  Heart,
  MapPin,
  Music,
  Video,
} from "lucide-react";
import Head from "next/head";
import Image from "next/image";
import { useEffect, useRef, useState } from "react";
import styled, { css } from "styled-components";
import nevuloImg from "../../assets/img/nevulo.jpg";
import { GrainOverlay } from "../../components/backgrounds/GrainOverlay";
import { SocialLinks } from "../../components/generics";
import { SimpleNavbar } from "../../components/navbar/simple";
import Socials from "../../constants/socials";

// House easing — same aggressive-deceleration family as the homepage
const EASE = "cubic-bezier(0.16, 1, 0.3, 1)";
const ERASE_TOTAL_MS = 1600;

/**
 * Whiteboard-erase entrance for the hero only. The hero is masked by an SVG
 * whose single zigzag path — stroked with a thick round cap, i.e. a circular
 * eraser head — is drawn on via an animated stroke-dashoffset. Wherever the
 * "eraser" has passed, the real hero content shows through; everywhere else
 * stays hidden, exactly like rubbing out a board left → right, top to bottom.
 * The rough in-out spline (0.7 0.02 0.26 0.99) gives each stroke the
 * shove-then-drag cadence of a real erasure.
 */
const ERASE_MASK_SVG = encodeURIComponent(
  `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 900 520" preserveAspectRatio="none">` +
    `<path d="M -140 40 L 1040 120 L -140 260 L 1040 350 L -140 490" ` +
    `fill="none" stroke="#fff" stroke-width="200" stroke-linecap="round" stroke-linejoin="round" ` +
    `pathLength="100" stroke-dasharray="100" stroke-dashoffset="100">` +
    `<animate attributeName="stroke-dashoffset" from="100" to="0" begin="0.15s" dur="1.15s" ` +
    `fill="freeze" calcMode="spline" keySplines="0.7 0.02 0.26 0.99" keyTimes="0;1"/>` +
    `</path></svg>`,
);

/** Applies the erase mask while active, then lifts it entirely (belt-and-braces:
    if the mask ever failed to animate, the hero still becomes visible). */
function useEraseReveal() {
  const [erasing, setErasing] = useState(true);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setErasing(false);
      return;
    }
    const timer = setTimeout(() => setErasing(false), ERASE_TOTAL_MS);
    return () => clearTimeout(timer);
  }, []);

  return erasing;
}

const CAROUSEL_ITEMS = [
  {
    icon: <BookOpen size={22} />,
    color: "#9074f2",
    title: "Learn",
    desc: "Articles, tutorials, and deep-dives on web development",
  },
  {
    icon: <Briefcase size={22} />,
    color: "#f59e0b",
    title: "Projects",
    desc: "Professional work and open-source contributions",
  },
  {
    icon: <Gamepad2 size={22} />,
    color: "#10b981",
    title: "Games",
    desc: "Roblox and Steam (soon)",
  },
  {
    icon: <Music size={22} />,
    color: "#ec4899",
    title: "Music",
    desc: "Drum & bass production, DJ sets",
  },
  {
    icon: <Video size={22} />,
    color: "#9146ff",
    title: "Videos & Live",
    desc: "Twitch streams and YouTube content",
  },
  {
    icon: <Heart size={22} />,
    color: "#ef4444",
    title: "Community",
    desc: "Discord server, legends, and more",
  },
];

function NevuloCarousel() {
  const trackRef = useRef<HTMLDivElement>(null);
  const pausedRef = useRef(false);

  const scrollByCard = (dir: 1 | -1) => {
    const track = trackRef.current;
    if (!track) return;
    const card = track.firstElementChild as HTMLElement | null;
    const step = card ? card.offsetWidth + 14 : 300;
    track.scrollBy({ left: dir * step, behavior: "smooth" });
  };

  // Gentle auto-advance; pauses while the user is hovering or touching
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const interval = setInterval(() => {
      const track = trackRef.current;
      if (!track || pausedRef.current || document.hidden) return;
      const card = track.firstElementChild as HTMLElement | null;
      const step = card ? card.offsetWidth + 14 : 300;
      const atEnd = track.scrollLeft + track.clientWidth >= track.scrollWidth - step / 2;
      if (atEnd) track.scrollTo({ left: 0, behavior: "smooth" });
      else track.scrollBy({ left: step, behavior: "smooth" });
    }, 4500);
    return () => clearInterval(interval);
  }, []);

  return (
    <CarouselWrapper
      onMouseEnter={() => {
        pausedRef.current = true;
      }}
      onMouseLeave={() => {
        pausedRef.current = false;
      }}
      onTouchStart={() => {
        pausedRef.current = true;
      }}
    >
      <CarouselArrow $side="left" aria-label="Previous" onClick={() => scrollByCard(-1)}>
        <ChevronLeft size={18} />
      </CarouselArrow>
      <CarouselTrack ref={trackRef}>
        {CAROUSEL_ITEMS.map((item) => (
          <CarouselCard key={item.title} $color={item.color}>
            <CardIcon $color={item.color}>{item.icon}</CardIcon>
            <CardTitle>{item.title}</CardTitle>
            <CardDesc>{item.desc}</CardDesc>
          </CarouselCard>
        ))}
      </CarouselTrack>
      <CarouselArrow $side="right" aria-label="Next" onClick={() => scrollByCard(1)}>
        <ChevronRight size={18} />
      </CarouselArrow>
    </CarouselWrapper>
  );
}

const CONTACT_LINKS = [
  { icon: faEnvelope, label: "Email", handle: Socials.Email, href: `mailto:${Socials.Email}` },
  { icon: faGithub, label: "GitHub", handle: "@Nevvulo", href: Socials.GitHub },
  { icon: faLinkedin, label: "LinkedIn", handle: "Blake Ward", href: Socials.LinkedIn },
  { icon: faTwitch, label: "Twitch", handle: "@Nevvulo", href: Socials.Twitch },
  { icon: faYoutube, label: "YouTube", handle: "@Nevvulo", href: Socials.YouTube },
  { icon: faReddit, label: "Reddit", handle: "r/Nevulo", href: Socials.Reddit },
  { icon: faMastodon, label: "Mastodon", handle: "@nevulo", href: Socials.Mastodon },
];

export default function Info() {
  const erasing = useEraseReveal();

  return (
    <PageWrapper>
      <Background aria-hidden="true" />
      <GrainOverlay />
      <SimpleNavbar />

      <MainContent>
        {/* Hero — revealed by the circular-eraser mask on first paint */}
        <HeroSection $erasing={erasing}>
          <ProfilePic src={nevuloImg} alt="Blake" width={52} height={52} />
          <TitleRow>
            <Border />
            <Title>Hi, I'm Blake</Title>
          </TitleRow>
          <Subtitle>Full-stack software engineer and content producer.</Subtitle>
          <MetaRow>
            <MetaItem>
              <MapPin size={14} />
              Melbourne, Australia
            </MetaItem>
            <MetaItem>
              <Briefcase size={14} />
              Senior Software Engineer
            </MetaItem>
          </MetaRow>
          <HeroActions>
            <GlassButton href="/resume.pdf" target="_blank" rel="noreferrer">
              <Download size={14} />
              Résumé
            </GlassButton>
            <GlassButton href={`mailto:${Socials.Email}`} $primary>
              Get in touch
            </GlassButton>
          </HeroActions>
          <HeroSocials>
            <SocialLinks direction="row" include={{ email: true, linkedIn: true, mastodon: true }} />
          </HeroSocials>
        </HeroSection>

        {/* What is nevulo? */}
        <WhatIsSection>
          <WhatIsTitle>what is nevulo?</WhatIsTitle>
          <NevuloCarousel />
        </WhatIsSection>

        {/* About */}
        <Section>
          <SectionKicker>WHO I AM</SectionKicker>
          <SectionTitle>about me</SectionTitle>
          <BioText>
            I'm a senior full-stack engineer with 7+ years across fintech, digital banking, and
            edtech. Most recently I helped build{" "}
            <HighlightLink href="https://unloan.com.au" target="_blank" rel="noreferrer">
              Unloan
            </HighlightLink>{" "}
            — Commonwealth Bank's digital home loan platform — working on core payment and account
            systems. Before that, I was a founding engineer at Flux Finance, building the product
            from early stage through its acquisition by Netwealth and running production
            infrastructure for 150,000 users.
          </BioText>
          <BioText>
            These days I run <strong>Nevulo Studios</strong> — a bot ecosystem deployed across 700+
            Discord servers, performance-critical audio services written in Rust, and a multiplayer
            Roblox game built from first principles.
          </BioText>
          <BioText>
            When I'm not writing code, I'm producing drum &amp; bass, streaming on Twitch, or lost
            in a game development rabbit hole.
          </BioText>
        </Section>

        {/* Stack */}
        <Section>
          <SectionKicker>TOOLS OF CHOICE</SectionKicker>
          <SectionTitle>stack</SectionTitle>
          <StackList>
            <StackItem>TypeScript</StackItem>
            <StackItem>React &amp; Next.js</StackItem>
            <StackItem>Node.js &amp; Bun</StackItem>
            <StackItem>Rust</StackItem>
            <StackItem>Swift &amp; iOS</StackItem>
            <StackItem>PostgreSQL</StackItem>
            <StackItem>AWS, GCP &amp; Azure</StackItem>
          </StackList>
        </Section>

        {/* Contact */}
        <Section id="contact">
          <SectionKicker>SAY HELLO</SectionKicker>
          <SectionTitle>contact</SectionTitle>
          <ContactGrid>
            {CONTACT_LINKS.map((link) => (
              <ContactRow
                key={link.label}
                href={link.href}
                target={link.href.startsWith("mailto") ? undefined : "_blank"}
                rel="me noreferrer"
              >
                <ContactIcon icon={link.icon} />
                <ContactLabel>{link.label}</ContactLabel>
                <ContactHandle>{link.handle}</ContactHandle>
              </ContactRow>
            ))}
          </ContactGrid>
          <SecurityNotice>
            Reporting a security vulnerability or privacy concern in one of my projects? Please
            reach out via email above.
          </SecurityNotice>
        </Section>
      </MainContent>

      <Head key="info">
        <title>nevulo - Info</title>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Protest+Revolution&display=swap"
          rel="stylesheet"
        />
        <meta
          name="description"
          content="About Blake (Nevulo) — a software engineer based in Melbourne, Australia — and how to get in touch."
        />
        <meta property="og:title" content="nevulo - Info" />
        <meta
          property="og:description"
          content="Software engineer based in Melbourne, Australia. Building exceptional digital experiences."
        />
        <meta property="og:url" content="https://nev.so/info" />
        <meta property="og:site_name" content="nevulo" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=Info&subtitle=Software%20Engineer%20%7C%20Melbourne%2C%20Australia"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="nevulo - Info" />
        <meta
          name="twitter:description"
          content="Software engineer based in Melbourne, Australia."
        />
        <meta
          name="twitter:image"
          content="https://nev.so/api/og?title=Info&subtitle=Software%20Engineer%20%7C%20Melbourne%2C%20Australia"
        />
      </Head>
    </PageWrapper>
  );
}

// ============================================
// Page chrome
// ============================================

const PageWrapper = styled.div`
  min-height: 100vh;
  width: 100%;
  display: flex;
  flex-direction: column;
  position: relative;
`;

/* Same baked noise-gradient background family as the homepage */
const Background = styled.div`
  position: fixed;
  inset: 0;
  z-index: -1;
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
    props.theme.background === "#fff"
      ? "no-repeat, no-repeat"
      : "repeat, no-repeat, no-repeat, no-repeat"};
  background-size: ${(props) =>
    props.theme.background === "#fff" ? "auto, auto" : "320px 320px, auto, auto, auto"};
  transform: translateZ(0);
`;

const MainContent = styled.main`
  flex: 1;
  width: 100%;
  max-width: 900px;
  margin: 0 auto;
  padding: 2rem 1.5rem 5rem;

  @media (max-width: 768px) {
    padding: 1.5rem 1rem 3rem;
  }
`;

// ============================================
// Hero
// ============================================

const HeroSection = styled.div<{ $erasing: boolean }>`
  margin-bottom: 4.5rem;
  padding: 2rem 0 0;
  display: flex;
  flex-direction: column;
  gap: 0.5rem;

  /* Circular-eraser reveal — mask is lifted once the erase completes */
  ${(props) =>
    props.$erasing &&
    css`
      -webkit-mask-image: url("data:image/svg+xml,${ERASE_MASK_SVG}");
      mask-image: url("data:image/svg+xml,${ERASE_MASK_SVG}");
      -webkit-mask-repeat: no-repeat;
      mask-repeat: no-repeat;
      -webkit-mask-size: 100% 100%;
      mask-size: 100% 100%;

      @media (prefers-reduced-motion: reduce) {
        -webkit-mask-image: none;
        mask-image: none;
      }
    `}
`;

const ProfilePic = styled(Image)`
  border-radius: 50%;
  margin-bottom: 1rem;
`;

const TitleRow = styled.div`
  display: flex;
  align-items: stretch;
`;

const Border = styled.div`
  background: #4f4dc1;
  width: 8px;
  border-radius: 12px;
  margin-right: 14px;
  flex-shrink: 0;
`;

const Title = styled.h1`
  color: ${(props) => props.theme.contrast};
  font-family: "Inter", var(--font-sans), sans-serif;
  font-weight: 900;
  line-height: 1;
  font-size: clamp(48px, 10vw, 84px);
  margin: 0;
  letter-spacing: -2.5px;
`;

const Subtitle = styled.h2`
  font-family: var(--font-serif-display);
  font-style: italic;
  color: ${(props) => props.theme.contrast};
  font-weight: 400;
  font-size: clamp(1.15rem, 2.5vw, 1.4rem);
  margin: 1.25rem 0 0.75rem;
  opacity: 0.75;
  letter-spacing: 0.2px;
`;

const MetaRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 1.5rem;
  margin: 0.25rem 0 1.25rem;
`;

const MetaItem = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  color: ${(props) => props.theme.contrast}70;

  svg {
    color: #9074f2;
  }
`;

const HeroActions = styled.div`
  display: flex;
  gap: 0.75rem;
  flex-wrap: wrap;
  margin-bottom: 0.5rem;
`;

/* Liquid-glass pill in the homepage's recipe */
const GlassButton = styled.a<{ $primary?: boolean }>`
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  padding: 9px 18px;
  border-radius: 999px;
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  text-transform: uppercase;
  letter-spacing: 1.2px;
  text-decoration: none;
  color: ${(props) => props.theme.contrast};
  background: ${(props) =>
    props.$primary
      ? "rgba(144, 116, 242, 0.16)"
      : props.theme.background === "#fff"
        ? "rgba(20, 18, 31, 0.05)"
        : "rgba(255, 255, 255, 0.06)"};
  border: 1px solid
    ${(props) =>
      props.$primary
        ? "rgba(144, 116, 242, 0.4)"
        : props.theme.background === "#fff"
          ? "rgba(20, 18, 31, 0.1)"
          : "rgba(255, 255, 255, 0.08)"};
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(16px) saturate(1.4);
  -webkit-backdrop-filter: blur(16px) saturate(1.4);
  transition:
    background 0.3s ${EASE},
    border-color 0.3s ${EASE},
    transform 0.3s ${EASE};

  &:hover {
    transform: translateY(-1px);
    background: ${(props) =>
      props.$primary
        ? "rgba(144, 116, 242, 0.26)"
        : props.theme.background === "#fff"
          ? "rgba(20, 18, 31, 0.09)"
          : "rgba(255, 255, 255, 0.1)"};
    border-color: ${(props) =>
      props.$primary ? "rgba(144, 116, 242, 0.6)" : "rgba(144, 116, 242, 0.35)"};
  }
`;

/* Scales the shared SocialLinks down, matching the homepage hero */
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

// ============================================
// What is nevulo? + carousel
// ============================================

const WhatIsSection = styled.section`
  text-align: center;
  margin-bottom: 4.5rem;
`;

const WhatIsTitle = styled.h2`
  font-family: "Protest Revolution", cursive;
  font-size: clamp(40px, 8vw, 72px);
  color: ${(props) => props.theme.contrast};
  margin: 0 0 2rem 0;
  letter-spacing: 2px;
  transform: rotate(-2deg);
`;

const CarouselWrapper = styled.div`
  position: relative;
`;

const CarouselTrack = styled.div`
  display: flex;
  gap: 14px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  padding: 4px 4px 18px;
  scrollbar-width: none;
  -webkit-mask-image: linear-gradient(
    to right,
    transparent 0,
    #000 28px,
    #000 calc(100% - 28px),
    transparent 100%
  );
  mask-image: linear-gradient(
    to right,
    transparent 0,
    #000 28px,
    #000 calc(100% - 28px),
    transparent 100%
  );

  &::-webkit-scrollbar {
    display: none;
  }
`;

const CarouselCard = styled.div<{ $color: string }>`
  flex: 0 0 min(280px, 74vw);
  scroll-snap-align: start;
  text-align: left;
  padding: 1.5rem;
  border-radius: 18px;
  background: ${(props) =>
    props.theme.background === "#fff" ? "rgba(20, 18, 31, 0.04)" : "rgba(255, 255, 255, 0.05)"};
  border: 1px solid
    ${(props) =>
      props.theme.background === "#fff" ? "rgba(20, 18, 31, 0.09)" : "rgba(255, 255, 255, 0.08)"};
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
  backdrop-filter: blur(16px) saturate(1.4);
  -webkit-backdrop-filter: blur(16px) saturate(1.4);
  transition:
    border-color 0.35s ${EASE},
    background 0.35s ${EASE},
    transform 0.35s ${EASE};

  &:hover {
    transform: translateY(-3px);
    background: ${(props) => props.$color}0d;
    border-color: ${(props) => props.$color}45;
  }
`;

const CardIcon = styled.div<{ $color: string }>`
  display: inline-flex;
  padding: 10px;
  border-radius: 12px;
  margin-bottom: 0.9rem;
  color: ${(props) => props.$color};
  background: ${(props) => props.$color}14;
  border: 1px solid ${(props) => props.$color}28;
`;

const CardTitle = styled.h3`
  font-family: var(--font-sans);
  font-size: 1rem;
  font-weight: 600;
  color: ${(props) => props.theme.contrast};
  margin: 0 0 0.3rem 0;
`;

const CardDesc = styled.p`
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  color: ${(props) => props.theme.contrast}65;
  margin: 0;
  line-height: 1.5;
`;

const CarouselArrow = styled.button<{ $side: "left" | "right" }>`
  position: absolute;
  top: 50%;
  ${(props) => (props.$side === "left" ? "left: -14px" : "right: -14px")};
  transform: translateY(-50%);
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 999px;
  cursor: pointer;
  color: ${(props) => props.theme.contrast};
  background: ${(props) =>
    props.theme.background === "#fff" ? "rgba(255, 255, 255, 0.75)" : "rgba(24, 20, 38, 0.75)"};
  border: 1px solid
    ${(props) =>
      props.theme.background === "#fff" ? "rgba(20, 18, 31, 0.12)" : "rgba(255, 255, 255, 0.1)"};
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.08);
  backdrop-filter: blur(16px) saturate(1.4);
  -webkit-backdrop-filter: blur(16px) saturate(1.4);
  opacity: 0.85;
  transition:
    opacity 0.3s ${EASE},
    transform 0.3s ${EASE};

  &:hover {
    opacity: 1;
    transform: translateY(-50%) scale(1.06);
  }

  @media (hover: none) {
    display: none;
  }
`;

// ============================================
// Sections
// ============================================

const Section = styled.section`
  margin-bottom: 4rem;
`;

const SectionKicker = styled.span`
  display: block;
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 600;
  letter-spacing: 2px;
  color: ${(props) => props.theme.contrast}45;
  margin-bottom: 0.4rem;
`;

const SectionTitle = styled.h2`
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(26px, 4vw, 38px);
  color: ${(props) => props.theme.contrast};
  letter-spacing: -1px;
  margin: 0 0 1.5rem 0;
  font-variation-settings: "BLED" 0, "SCAN" 0;
`;

const BioText = styled.p`
  font-family: var(--font-sans);
  font-size: 1rem;
  line-height: 1.8;
  color: ${(props) => props.theme.contrast}90;
  margin: 0 0 1.1rem 0;
  max-width: 68ch;

  strong {
    color: ${(props) => props.theme.contrast};
    font-weight: 600;
  }
`;

const HighlightLink = styled.a`
  color: #f59e0b;
  text-decoration: none;
  font-weight: 500;
  transition: opacity 0.2s;

  &:hover {
    opacity: 0.8;
    text-decoration: underline;
  }
`;

// ============================================
// Stack
// ============================================

const StackList = styled.ul`
  list-style: none;
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: 0.35rem 0;
  margin: 0;
  padding: 0;
`;

const StackItem = styled.li`
  font-family: var(--font-mono);
  font-size: 0.9375rem;
  color: ${(props) => props.theme.contrast}85;
  white-space: nowrap;

  &:not(:last-child)::after {
    content: "·";
    margin: 0 0.85rem;
    color: ${(props) => props.theme.contrast}30;
  }
`;

// ============================================
// Contact
// ============================================

const ContactGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 0.75rem;

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const ContactRow = styled.a`
  display: flex;
  align-items: center;
  gap: 0.9rem;
  padding: 0.9rem 1.1rem;
  border-radius: 14px;
  text-decoration: none;
  background: ${(props) =>
    props.theme.background === "#fff" ? "rgba(20, 18, 31, 0.04)" : "rgba(255, 255, 255, 0.05)"};
  border: 1px solid
    ${(props) =>
      props.theme.background === "#fff" ? "rgba(20, 18, 31, 0.09)" : "rgba(255, 255, 255, 0.08)"};
  box-shadow: inset 0 1px 0 rgba(255, 255, 255, 0.06);
  transition:
    background 0.3s ${EASE},
    border-color 0.3s ${EASE},
    transform 0.3s ${EASE};

  &:hover {
    transform: translateY(-1px);
    background: rgba(144, 116, 242, 0.1);
    border-color: rgba(144, 116, 242, 0.35);
  }
`;

const ContactIcon = styled(FontAwesomeIcon)`
  width: 20px !important;
  height: 20px !important;
  flex-shrink: 0;
  color: ${(props) => props.theme.contrast};
  opacity: 0.85;
`;

const ContactLabel = styled.span`
  font-family: var(--font-sans);
  font-size: 0.9375rem;
  font-weight: 600;
  color: ${(props) => props.theme.contrast};
`;

const ContactHandle = styled.span`
  font-family: var(--font-mono);
  font-size: 0.8125rem;
  color: ${(props) => props.theme.contrast}55;
  margin-left: auto;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const SecurityNotice = styled.p`
  font-family: var(--font-sans);
  font-size: 0.8125rem;
  color: ${(props) => props.theme.contrast}50;
  margin: 1.25rem 0 0;
`;
