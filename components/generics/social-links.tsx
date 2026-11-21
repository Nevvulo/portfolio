"use client";

import type { IconDefinition } from "@fortawesome/fontawesome-svg-core";
import {
  faGithub,
  faLinkedin,
  faMastodon,
  faReddit,
  faTiktok,
  faTwitch,
  faYoutube,
} from "@fortawesome/free-brands-svg-icons";
import { faEnvelope } from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import type React from "react";
import type { CSSProperties } from "react";
import styled, { css } from "styled-components";
import { FadeUpGroup } from "@/components/motion/FadeUp";
import Socials from "../../constants/socials";
import type { ContainerProps } from "../container";
import { Magnetize } from "../effects/Magnetize";

export type SocialPlatform =
  | "github"
  | "linkedin"
  | "twitch"
  | "youtube"
  | "mastodon"
  | "reddit"
  | "email"
  | "tiktok";

const PLATFORMS: Record<SocialPlatform, { label: string; href: string; icon: IconDefinition }> = {
  github: { label: "GitHub", href: Socials.GitHub, icon: faGithub },
  linkedin: { label: "LinkedIn", href: Socials.LinkedIn, icon: faLinkedin },
  twitch: { label: "Twitch", href: Socials.Twitch, icon: faTwitch },
  youtube: { label: "YouTube", href: Socials.YouTube, icon: faYoutube },
  mastodon: { label: "Mastodon", href: Socials.Mastodon, icon: faMastodon },
  reddit: { label: "Reddit", href: Socials.Reddit, icon: faReddit },
  email: { label: "E-mail", href: `mailto:${Socials.Email}`, icon: faEnvelope },
  tiktok: { label: "TikTok", href: Socials.TikTok, icon: faTiktok },
};

interface ExtraSocialLinks {
  linkedIn?: boolean;
  email?: boolean;
  tiktok?: boolean;
  mastodon?: boolean;
}

export type SocialLinksProps = ContainerProps & {
  include?: ExtraSocialLinks;
  /** Overrides the icon colour (default: --ink-muted, --rose on hover) */
  color?: string;
  hideTwitch?: boolean;
  /** Magnetise each icon: cursor glow snaps onto it and the icon fills rose */
  magnetize?: boolean;
  onHoverChange?: (isHovered: boolean) => void;
  /** Exactly these platforms, in this order (takes precedence over `include` / `hideTwitch`) */
  platforms?: SocialPlatform[];
  /** Icon size in px (default 20) */
  size?: number;
  /** Reveal the icons one by one as a FadeUp sm group (spec §9.2) */
  reveal?: { immediate?: boolean; baseDelay?: number; stagger?: number };
};

/** The original set and order, for callers that only pass `include` / `hideTwitch` */
function legacyPlatforms(include: ExtraSocialLinks, hideTwitch: boolean): SocialPlatform[] {
  const list: SocialPlatform[] = [];
  if (!hideTwitch) list.push("twitch");
  list.push("youtube");
  if (include.tiktok) list.push("tiktok");
  list.push("reddit", "github");
  if (include.email) list.push("email");
  if (include.linkedIn) list.push("linkedin");
  if (include.mastodon) list.push("mastodon");
  return list;
}

/**
 * A row (or column) of social icons. Quiet by default: --ink-muted glyphs
 * that turn --rose on hover, 14px apart, with a generous hit area that keeps
 * the visual spacing.
 */
export const SocialLinks: React.FC<SocialLinksProps> = ({
  direction = "column",
  className,
  include = {},
  color,
  hideTwitch = false,
  magnetize = false,
  onHoverChange,
  platforms,
  size = 20,
  reveal,
}) => {
  const list = platforms ?? legacyPlatforms(include, hideTwitch);

  const handleHover = (isHovered: boolean, platform: SocialPlatform) => {
    // Don't trigger the extra "v" animation for Reddit
    if (platform === "reddit") return;
    onHoverChange?.(isHovered);
  };

  const items = list.map((platform) => {
    const { label, href, icon } = PLATFORMS[platform];
    const isMail = href.startsWith("mailto:");
    const link = (
      <IconLink
        aria-label={label}
        href={href}
        target={isMail ? undefined : "_blank"}
        rel={isMail ? undefined : "me noreferrer"}
        $color={color}
        onMouseEnter={() => handleHover(true, platform)}
        onMouseLeave={() => handleHover(false, platform)}
      >
        <FontAwesomeIcon icon={icon} aria-hidden="true" />
      </IconLink>
    );
    return (
      <li key={platform}>
        {magnetize ? (
          <Magnetize move={false} fill glow="snap">
            {link}
          </Magnetize>
        ) : (
          link
        )}
      </li>
    );
  });

  const style = { "--social-size": `${size}px` } as CSSProperties;

  if (reveal) {
    return (
      <RevealList
        forwardedAs="ul"
        className={className}
        style={style}
        $direction={direction}
        size="sm"
        immediate={reveal.immediate}
        baseDelay={reveal.baseDelay}
        stagger={reveal.stagger ?? 50}
      >
        {items}
      </RevealList>
    );
  }

  return (
    <PlainList className={className} style={style} $direction={direction}>
      {items}
    </PlainList>
  );
};

type ListStyling = { $direction: ContainerProps["direction"] };

const listStyles = css<ListStyling>`
  display: flex;
  flex-direction: ${(p) => p.$direction ?? "column"};
  flex-wrap: wrap;
  align-items: center;
  gap: 14px;
  margin: 0;
  padding: 0;
  list-style: none;

  li {
    display: flex;
  }
`;

const PlainList = styled.ul<ListStyling>`
  ${listStyles}
`;

const RevealList = styled(FadeUpGroup)<ListStyling>`
  ${listStyles}
`;

const IconLink = styled.a<{ $color?: string }>`
  /* an 8px pad on every side, pulled back so the icons sit 14px apart */
  display: inline-flex;
  align-items: center;
  justify-content: center;
  padding: 8px;
  margin: -8px;
  border-radius: var(--r-pill);
  color: ${(p) => p.$color ?? "var(--ink-muted)"};
  transition: color var(--dur-micro) var(--ease-silk);

  svg {
    display: block;
    width: var(--social-size, 20px);
    height: var(--social-size, 20px);
  }

  @media (hover: hover) {
    &:hover {
      color: var(--rose);
    }
  }

  &:focus-visible {
    color: var(--rose);
  }
`;
