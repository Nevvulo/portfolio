import { m, useReducedMotion } from "framer-motion";
import { Github, Globe, X } from "lucide-react";
import Image from "next/image";
import styled from "styled-components";
import { Button } from "@/components/ui/Button";
import { DUR, EASE_ARRAY } from "@/constants/motion";
import type { Project, Role, Technology } from "@/src/db/types";

const OVERLAY_ENTER = { duration: DUR.micro / 1000, ease: EASE_ARRAY.silk };
const OVERLAY_EXIT = { duration: DUR.exit / 1000, ease: EASE_ARRAY.exit };

/**
 * A sheet section's entrance: an explicit silk tween (framer's default for `y`
 * is a bouncy spring), or opacity only, 400ms linear, under reduced motion
 * (spec §5.1, §5.2).
 */
function sectionEntrance(reduceMotion: boolean, delay: number, offset: number) {
  if (reduceMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      transition: { delay, duration: 0.4, ease: "linear" as const },
    };
  }
  return {
    initial: { opacity: 0, y: offset },
    animate: { opacity: 1, y: 0 },
    transition: { delay, duration: DUR.reveal / 1000, ease: EASE_ARRAY.silk },
  };
}

interface ProjectExpandedProps {
  project: Project;
  onClose: () => void;
  technologies: Map<string, Technology>;
  roles: Map<string, Role>;
}

/**
 * The project sheet opened from a /work timeline card. /work is dark in both
 * colour modes (its root sets data-theme="dark"), so everything here reads
 * the CSS tokens rather than the styled-components theme.
 */
export function ProjectExpanded({ project, onClose, technologies, roles }: ProjectExpandedProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const timeline = project.timeline as { startYear: number; endYear?: number };
  const links = project.links as { github?: string; website?: string } | null;
  const techKeys = (project.technologies ?? []) as string[];
  const roleKeys = (project.roles ?? []) as string[];
  const contentSections = (project.contentSections ?? []) as Array<{
    id: string;
    emoji?: string;
    header: string;
    subheader?: string;
    subheaderColor?: string;
    text: string;
  }>;

  // Resolve tech and role badges from the maps
  const resolvedTechnologies = techKeys
    .map((key) => technologies.get(key))
    .filter(Boolean) as Technology[];
  const resolvedRoles = roleKeys.map((key) => roles.get(key)).filter(Boolean) as Role[];

  // The sheet is always dark, so the light-on-dark logo is always the right one
  const logoUrl = project.logoUrl;

  const timelineText = timeline.endYear
    ? `${timeline.startYear} – ${timeline.endYear}`
    : `${timeline.startYear} – now`;

  return (
    <Overlay
      initial={{ opacity: 0 }}
      animate={{ opacity: 1, transition: OVERLAY_ENTER }}
      exit={{ opacity: 0, transition: OVERLAY_EXIT }}
      onClick={onClose}
    >
      <ExpandedCard
        layoutId={`project-card-${project.slug}`}
        onClick={(e) => e.stopPropagation()}
        $background={project.background}
      >
        <CloseButton type="button" onClick={onClose} aria-label="Close">
          <X size={20} />
        </CloseButton>

        <CardHeader>
          {logoUrl && project.logoWidth && project.logoHeight && (
            <LogoContainer layoutId={`project-logo-${project.slug}`}>
              <Image
                src={logoUrl}
                width={Math.min(project.logoWidth, 120)}
                height={Math.min(project.logoHeight, 120)}
                alt={`${project.name} Logo`}
                style={{ objectFit: "contain" }}
              />
            </LogoContainer>
          )}
          <TitleSection>
            <ProjectName layoutId={`project-name-${project.slug}`}>{project.name}</ProjectName>
            <ProjectSubtitle layoutId={`project-subtitle-${project.slug}`}>
              {project.shortDescription}
            </ProjectSubtitle>
          </TitleSection>
        </CardHeader>

        <MetaRow>
          <TimelineBadge>{timelineText}</TimelineBadge>
          {project.maintained && <MaintainedTag>maintained</MaintainedTag>}
        </MetaRow>

        {/* Badges */}
        {(resolvedTechnologies.length > 0 || resolvedRoles.length > 0) && (
          <BadgesContainer {...sectionEntrance(reduceMotion, 0.1, 10)}>
            {resolvedTechnologies.map((tech) => (
              <TechBadge key={tech.key} $color={tech.color}>
                {tech.label}
              </TechBadge>
            ))}
            {resolvedRoles.map((role) => (
              <RoleBadge key={role.key} $color={role.color} title={role.description}>
                {role.label}
              </RoleBadge>
            ))}
          </BadgesContainer>
        )}

        {/* Links */}
        {links && (links.github || links.website) && (
          <LinksRow {...sectionEntrance(reduceMotion, 0.15, 10)}>
            {links.github && (
              <Button
                variant="ghost"
                size="sm"
                href={links.github}
                external
                rel="noopener noreferrer"
                icon={<Github />}
              >
                GitHub
              </Button>
            )}
            {links.website && (
              <Button
                variant="ghost"
                size="sm"
                href={links.website}
                external
                rel="noopener noreferrer"
                icon={<Globe />}
              >
                Website
              </Button>
            )}
          </LinksRow>
        )}

        {/* Content Sections */}
        <ContentSections>
          {contentSections.map((section, index) => (
            <ContentSection
              key={section.id}
              {...sectionEntrance(reduceMotion, 0.2 + index * 0.05, 20)}
            >
              {/* the section's emoji stays in the data but is not rendered (spec §1, #10) */}
              <SectionHeader>{section.header}</SectionHeader>
              {section.subheader && (
                <SectionSubheader $color={section.subheaderColor}>
                  {section.subheader}
                </SectionSubheader>
              )}
              <SectionText>{section.text}</SectionText>
            </ContentSection>
          ))}
        </ContentSections>
      </ExpandedCard>
    </Overlay>
  );
}

const Overlay = styled(m.div)`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  /* a deep plum scrim; no backdrop-filter outside the nav (spec §1, #11) */
  background: color-mix(in srgb, var(--bg-deep) 88%, transparent);
  z-index: 100;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 20px;
  overflow-y: auto;
  color: var(--ink);

  @media (max-width: 767px) {
    padding: 12px;
    align-items: flex-start;
  }
`;

const ExpandedCard = styled(m.div)<{ $background?: string }>`
  position: relative;
  width: 100%;
  max-width: 650px;
  max-height: 90vh;
  overflow-y: auto;
  background: var(--bg-raised);
  border: 1px solid var(--hairline);
  border-radius: var(--r-xl);
  box-shadow: var(--surface-shadow);
  padding: 32px;

  @media (max-width: 767px) {
    padding: 20px;
    border-radius: var(--r-lg);
    max-height: 95vh;
    margin: auto 0;
  }

  /* the project's own brand gradient, washed in behind the header */
  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    right: 0;
    height: 120px;
    background: ${(p) => p.$background || "color-mix(in srgb, var(--lilac) 40%, transparent)"};
    border-radius: inherit;
    border-bottom-left-radius: 0;
    border-bottom-right-radius: 0;
    opacity: 0.3;
    z-index: 0;
    mask-image: linear-gradient(to bottom, black 40%, transparent);
    -webkit-mask-image: linear-gradient(to bottom, black 40%, transparent);

    @media (max-width: 767px) {
      height: 80px;
    }
  }
`;

const CloseButton = styled.button`
  position: absolute;
  top: 16px;
  right: 16px;
  width: 40px;
  height: 40px;
  border: 1px solid var(--hairline-strong);
  border-radius: 50%;
  background: color-mix(in srgb, var(--bg) 60%, transparent);
  color: var(--ink);
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 10;
  transition:
    transform var(--dur-hover) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      transform: scale(1.06);
      border-color: color-mix(in srgb, var(--rose) 60%, transparent);
    }
  }

  &:active {
    transform: scale(0.97);
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover,
    &:active {
      transform: none;
    }
  }
`;

const CardHeader = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  align-items: flex-start;
  gap: 16px;
  margin-bottom: 16px;
  padding-right: 48px;

  @media (max-width: 767px) {
    gap: 12px;
  }
`;

const LogoContainer = styled(m.div)`
  flex-shrink: 0;
`;

const TitleSection = styled.div`
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

/* Card-title recipe (spec §7.5): Fraunces roman, SOFT 50, weight 560. An h2: the page's h1 is "work" */
const ProjectName = styled(m.h2)`
  margin: 0;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: 28px;
  font-weight: 560;
  letter-spacing: -0.015em;
  line-height: 1.1;
  color: var(--ink);

  @media (max-width: 767px) {
    font-size: 22px;
  }
`;

/* Lede recipe, sized for the sheet */
const ProjectSubtitle = styled(m.p)`
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-size: 18px;
  font-weight: 360;
  line-height: 1.38;
  color: var(--ink-muted);

  @media (max-width: 767px) {
    font-size: 16px;
  }
`;

const MetaRow = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 10px 14px;
  margin-top: 8px;
  margin-bottom: 20px;
`;

/* The year range is a data readout: Fira Code (spec §3.2). Sixtyfour stays on the year buttons only */
const TimelineBadge = styled.span`
  padding: 6px 12px;
  border-radius: var(--r-xs);
  border: 1px solid var(--hairline);
  background: color-mix(in srgb, var(--bg-deep) 70%, transparent);
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
  font-size: 13px;
  font-weight: 500;
  color: var(--ink);
`;

/* A handwritten tag in honey, like the "soon!" tags (spec §7.6) */
const MaintainedTag = styled.span`
  display: inline-block;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 15px;
  font-weight: 450;
  line-height: 1.2;
  color: var(--honey);
  rotate: -3deg;
`;

const BadgesContainer = styled(m.div)`
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 20px;
`;

/* Pastel pills (spec §7.5): the tech's own colour, mixed toward ink so it always reads on the dark sheet */
const TechBadge = styled.span<{ $color?: string }>`
  --pill: ${(p) => p.$color || "var(--lilac)"};
  display: inline-flex;
  align-items: center;
  padding: 4px 11px;
  border-radius: var(--r-pill);
  border: 1px solid color-mix(in srgb, var(--pill) 38%, transparent);
  background: color-mix(in srgb, var(--pill) 16%, transparent);
  color: color-mix(in srgb, var(--pill) 55%, var(--ink));
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
`;

const RoleBadge = styled.span<{ $color?: string }>`
  display: inline-flex;
  align-items: center;
  padding: 4px 11px;
  border-radius: var(--r-pill);
  background: ${(p) => p.$color || "var(--surface)"};
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 600;
  line-height: 1.4;
`;

const LinksRow = styled(m.div)`
  position: relative;
  z-index: 1;
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 28px;
`;

const ContentSections = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  gap: 28px;
`;

const ContentSection = styled(m.div)`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

/* H3 recipe (spec §3.3) */
const SectionHeader = styled.h3`
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: clamp(22px, 1vw + 16px, 26px);
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.15;
  text-transform: lowercase;
  color: var(--ink);
`;

const SectionSubheader = styled.span<{ $color?: string }>`
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 600;
  color: ${(p) => (p.$color ? `color-mix(in srgb, ${p.$color} 70%, var(--ink))` : "var(--ink-faint)")};
`;

const SectionText = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.65;
  color: var(--ink-muted);
  white-space: pre-line;
`;
