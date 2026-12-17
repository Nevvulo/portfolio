import { useQuery as useRQ } from "@tanstack/react-query";
import Head from "next/head";
import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import styled, { css, keyframes } from "styled-components";
import { Annotation } from "@/components/decor/Annotation";
import { PageFooter } from "@/components/editorial/Colophon";
import { PageHeader } from "@/components/editorial/PageHeader";
import { FadeUp, FadeUpGroup } from "@/components/motion/FadeUp";
import { TextLink } from "@/components/ui/TextLink";
import { STAGGER } from "@/constants/motion";
import { avatarFor } from "@/lib/brand";
import { useVeil } from "@/lib/veil-store";
import { getCreditsPage } from "@/src/db/client/queries";
import { SimpleNavbar } from "../../components/navbar/simple";

/** The first content block follows the PageHeader entrance (spec §5.4) */
const FIRST_BLOCK_DELAY_MS = 420;
/** ms between supporter rows */
const USER_STAGGER_MS = 45;

/**
 * True while the page entrance plays (spec §5.4). A block that reveals by then
 * was on screen at load, so it waits its turn behind the PageHeader; sections
 * that arrive or scroll in later play straight away.
 */
function useEntering(): boolean {
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setEntering(false), FIRST_BLOCK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return entering;
}

type CreditUser = {
  id: number;
  displayName: string;
  username: string | null;
  avatarUrl: string | null;
  tier: string;
  twitchSubTier?: number | null;
  discordBooster?: boolean | null;
  clerkPlan?: string | null;
  clerkPlanStatus?: string | null;
  isCreator?: boolean;
  role?: number | null;
};

function UserCard({ user, badge }: { user: CreditUser; badge?: string }) {
  const profileUrl = user.username ? `/@${user.username}` : null;

  const content = (
    <UserCardInner $clickable={!!profileUrl}>
      <UserAvatar>
        {avatarFor(user) ? (
          <Image
            src={avatarFor(user) ?? ""}
            alt={user.displayName}
            width={48}
            height={48}
            style={{ borderRadius: "50%" }}
          />
        ) : (
          <AvatarPlaceholder>{user.displayName.charAt(0).toUpperCase()}</AvatarPlaceholder>
        )}
      </UserAvatar>
      <UserInfo>
        <UserName>{user.displayName}</UserName>
        {user.username && <Username>@{user.username}</Username>}
      </UserInfo>
      {badge && <UserBadge $type={badge}>{badge}</UserBadge>}
    </UserCardInner>
  );

  if (profileUrl) {
    return <UserCardLink href={profileUrl}>{content}</UserCardLink>;
  }

  return <UserCardWrapper>{content}</UserCardWrapper>;
}

type PaginatedSection = {
  items: CreditUser[];
  hasMore: boolean;
  total: number;
};

type CreditsSectionConfig = {
  title: string;
  section: PaginatedSection;
  badge?: string;
};

/** When a section's header, rows and "more" note start, in ms */
type SectionTimeline = { header: number; rows: number; more: number };

/**
 * The entrance slots for each section in page order: every section starts
 * once the rows above it have, so whatever is on screen at load plays top
 * to bottom. Returns the slot after the last section too.
 */
function entranceTimeline(sections: CreditsSectionConfig[], start: number) {
  let cursor = start;
  const slots = sections.map(({ section }): SectionTimeline => {
    const header = cursor;
    const rows = header + STAGGER.block;
    const more =
      rows + Math.min(section.items.length - 1, STAGGER.maxSteps) * USER_STAGGER_MS + STAGGER.block;
    cursor = section.hasMore ? more + STAGGER.block : more;
    return { header, rows, more };
  });
  return { slots, end: cursor };
}

const NO_DELAY: SectionTimeline = { header: 0, rows: 0, more: 0 };

function CreditsSection({
  title,
  section,
  badge,
  timeline = NO_DELAY,
}: CreditsSectionConfig & { timeline?: SectionTimeline }) {
  return (
    <Section>
      <SectionHeader size="sm" delay={timeline.header}>
        <SectionTitle>{title}</SectionTitle>
        <UserCount>{section.total}</UserCount>
      </SectionHeader>
      <UsersGrid size="sm" stagger={USER_STAGGER_MS} baseDelay={timeline.rows}>
        {section.items.map((user) => (
          <UserCard key={user.id} user={user} badge={badge} />
        ))}
      </UsersGrid>
      {section.hasMore && (
        <FadeUp size="sm" delay={timeline.more}>
          <ShowMoreNote>+ {section.total - section.items.length} more supporters</ShowMoreNote>
        </FadeUp>
      )}
    </Section>
  );
}

export default function CreditsPage() {
  useVeil({ intensity: 0.75, dimTo: 0.72, motion: "live", warm: 0, heroBoost: false });
  const entering = useEntering();

  const { data: credits } = useRQ({
    queryKey: ["creditsPage"],
    queryFn: () => getCreditsPage(),
    staleTime: 60_000,
  });

  const isLoading = credits === undefined;

  const totalSupporters =
    credits &&
    credits.staff.total +
      credits.superLegendII.total +
      credits.superLegendI.total +
      credits.twitch.tier3.total +
      credits.twitch.tier2.total +
      credits.twitch.tier1.total +
      credits.discordBoosters.total +
      credits.contributors.total;

  const sections: CreditsSectionConfig[] = credits
    ? [
        { title: "Staff", section: credits.staff, badge: "Staff" },
        { title: "Super Legend II", section: credits.superLegendII, badge: "SL II" },
        { title: "Super Legend I", section: credits.superLegendI, badge: "SL I" },
        { title: "Twitch Tier 3", section: credits.twitch.tier3, badge: "T3" },
        { title: "Twitch Tier 2", section: credits.twitch.tier2, badge: "T2" },
        { title: "Twitch Tier 1", section: credits.twitch.tier1, badge: "T1" },
        { title: "Discord Boosters", section: credits.discordBoosters, badge: "Booster" },
        { title: "Contributors", section: credits.contributors, badge: "Contributor" },
      ].filter(({ section }) => section.items.length > 0)
    : [];

  // Entrance timeline (spec §5.4); after the entrance everything plays as it scrolls in
  const timeline = entranceTimeline(sections, FIRST_BLOCK_DELAY_MS);
  const footerDelay = isLoading
    ? FIRST_BLOCK_DELAY_MS + STAGGER.block
    : sections.length > 0
      ? timeline.end
      : FIRST_BLOCK_DELAY_MS + 3 * STAGGER.block;

  return (
    <CreditsView>
      <SimpleNavbar />
      <PageHeader
        title="credits"
        annotation="the people who helped"
        lede="Thank you to everyone who supports what I make."
        actions={
          isLoading ? (
            <SkeletonSupporterCount />
          ) : totalSupporters !== undefined && totalSupporters > 0 ? (
            <SupporterCount>
              {totalSupporters} {totalSupporters === 1 ? "supporter" : "supporters"} and counting
            </SupporterCount>
          ) : null
        }
      />

      <ContentContainer>
        {isLoading ? (
          <FadeUp variant="lift" delay={entering ? FIRST_BLOCK_DELAY_MS : 0}>
            <SectionsContainer aria-hidden="true">
              <SkeletonSection />
              <SkeletonSection />
              <SkeletonSection cardCount={4} />
            </SectionsContainer>
          </FadeUp>
        ) : (
          <SectionsContainer>
            {sections.map((config, i) => (
              <CreditsSection
                key={config.title}
                {...config}
                timeline={entering ? timeline.slots[i] : undefined}
              />
            ))}

            {totalSupporters === 0 && (
              <EmptyState variant="lift" delay={entering ? FIRST_BLOCK_DELAY_MS : 0}>
                <Annotation delay={entering ? FIRST_BLOCK_DELAY_MS + STAGGER.block : 0}>
                  Be the first!
                </Annotation>
                <FadeUp delay={(entering ? FIRST_BLOCK_DELAY_MS + STAGGER.block : 0) + 80}>
                  <EmptyDescription>
                    No supporters have opted into the credits page yet.
                    <br />
                    <TextLink href="/support">Become a supporter</TextLink> and enable &quot;Show on
                    credits&quot; in your account settings!
                  </EmptyDescription>
                </FadeUp>
              </EmptyState>
            )}
          </SectionsContainer>
        )}

        <FadeUp size="sm" delay={entering ? footerDelay : 0}>
          <FooterNote>
            Want to appear here? <TextLink href="/support">Become a supporter</TextLink> and enable
            &quot;Show on credits&quot; in your{" "}
            <TextLink href="/account">account settings</TextLink>.
          </FooterNote>
        </FadeUp>
      </ContentContainer>

      <PageFooter />

      <Head>
        <title>Credits | Nevulo</title>
        <meta name="description" content="Thank you to everyone who supports what I make." />
        <meta property="og:title" content="Credits | Nevulo" />
        <meta property="og:description" content="Thank you to everyone who supports what I make." />
        <meta property="og:url" content="https://nev.so/credits" />
        <meta property="og:site_name" content="Nevulo" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=Credits&subtitle=Thank%20you%20to%20my%20supporters"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Credits | Nevulo" />
        <meta
          name="twitter:description"
          content="Thank you to everyone who supports what I make."
        />
        <meta
          name="twitter:image"
          content="https://nev.so/api/og?title=Credits&subtitle=Thank%20you%20to%20my%20supporters"
        />
      </Head>
    </CreditsView>
  );
}

const CreditsView = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  width: 100%;
`;

const ContentContainer = styled.main`
  flex: 1;
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
  /* the page footer brings its own gap */
`;

const SupporterCount = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 15px;
  font-weight: 600;
  font-variant-numeric: lining-nums proportional-nums;
  color: var(--rose);
`;

/* skeletons breathe (opacity only) instead of sweeping a gradient */
const breathe = keyframes`
  from {
    opacity: 1;
  }
  to {
    opacity: 0.45;
  }
`;

const skeletonBase = css`
  border-radius: var(--r-xs);
  background: color-mix(in srgb, var(--ink) 8%, transparent);

  @media (prefers-reduced-motion: no-preference) {
    animation: ${breathe} 1.1s var(--ease-sway) infinite alternate;
  }
`;

const SkeletonBlock = styled.div`
  ${skeletonBase}
`;

function SkeletonSection({ cardCount = 6 }: { cardCount?: number }) {
  return (
    <Section>
      <SkeletonHeader>
        <SkeletonTitle />
        <SkeletonCount />
      </SkeletonHeader>
      <SkeletonGrid>
        {Array.from({ length: cardCount }).map((_, i) => (
          // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length skeleton grid
          <SkeletonCard key={i}>
            <SkeletonAvatar />
            <SkeletonInfo>
              <SkeletonName />
              <SkeletonUsername />
            </SkeletonInfo>
            <SkeletonBadge />
          </SkeletonCard>
        ))}
      </SkeletonGrid>
    </Section>
  );
}

const SkeletonHeader = styled.div`
  display: flex;
  align-items: baseline;
  gap: 14px;
  margin-bottom: 10px;
`;

const SkeletonTitle = styled(SkeletonBlock)`
  width: 160px;
  height: 26px;
`;

const SkeletonCount = styled(SkeletonBlock)`
  width: 24px;
  height: 14px;
`;

const SkeletonAvatar = styled(SkeletonBlock)`
  width: 48px;
  height: 48px;
  border-radius: 50%;
  flex-shrink: 0;
`;

const SkeletonInfo = styled.div`
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 6px;
`;

const SkeletonName = styled(SkeletonBlock)`
  width: 96px;
  height: 16px;
`;

const SkeletonUsername = styled(SkeletonBlock)`
  width: 64px;
  height: 12px;
`;

const SkeletonBadge = styled(SkeletonBlock)`
  width: 44px;
  height: 22px;
  border-radius: var(--r-pill);
  flex-shrink: 0;
`;

const SkeletonSupporterCount = styled(SkeletonBlock)`
  width: 180px;
  height: 16px;
`;

const SectionsContainer = styled.div`
  display: flex;
  flex-direction: column;
  gap: clamp(48px, 6vw, 72px);
`;

const Section = styled.section``;

const SectionHeader = styled(FadeUp)`
  display: flex;
  align-items: baseline;
  gap: 14px;
  margin-bottom: 10px;
`;

/* the H3 recipe (spec §3.3) on a semantic h2 */
const SectionTitle = styled.h2`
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

const UserCount = styled.span`
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
`;

const rowsGrid = css`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(300px, 1fr));
  column-gap: 40px;

  @media (max-width: 400px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

const UsersGrid = styled(FadeUpGroup)`
  ${rowsGrid}
`;

const SkeletonGrid = styled.div`
  ${rowsGrid}
`;

/* the stitched rule from the /info scrapbook rows (spec §9.4) */
const stitchedRow = css`
  position: relative;
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 2px;

  &::after {
    content: "";
    position: absolute;
    left: 0;
    right: 0;
    bottom: 0;
    height: 1.5px;
    background: repeating-linear-gradient(
      90deg,
      var(--hairline-strong) 0 6px,
      transparent 6px 12px
    );
  }
`;

const SkeletonCard = styled.div`
  ${stitchedRow}
`;

const UserCardWrapper = styled.div``;

const UserName = styled.div`
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-weight: 500;
  font-size: 19px;
  letter-spacing: -0.01em;
  line-height: 1.2;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  transition: color var(--dur-micro) var(--ease-silk);
`;

const UserCardLink = styled(Link)`
  display: block;
  text-decoration: none;
  color: inherit;
  border-radius: var(--r-sm);

  @media (hover: hover) {
    &:hover ${UserName} {
      color: var(--rose);
    }
  }
`;

const UserCardInner = styled.div<{ $clickable: boolean }>`
  ${stitchedRow}
  cursor: ${(props) => (props.$clickable ? "pointer" : "default")};
`;

const UserAvatar = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 50%;
  overflow: hidden;
  flex-shrink: 0;
`;

const AvatarPlaceholder = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--lilac) 18%, transparent);
  color: var(--ink);
  font-family: var(--font-serif-display);
  font-weight: 600;
  font-size: 19px;
`;

const UserInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const Username = styled.div`
  margin-top: 2px;
  font-family: var(--font-sans);
  font-size: 13.5px;
  color: var(--ink-faint);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

type BadgeTone = "rose" | "lilac" | "honey" | "mint";

const BADGE_TONES: Record<string, BadgeTone> = {
  Staff: "rose",
  "SL II": "honey",
  "SL I": "lilac",
  T3: "lilac",
  T2: "lilac",
  T1: "lilac",
  Booster: "rose",
  Contributor: "mint",
};

/* §7.5 pastel pills; mint has no token, so its two spec values live here */
const badgeTone = (tone: BadgeTone | undefined) => {
  switch (tone) {
    case "rose":
      return css`
        color: var(--rose);
        background: color-mix(in srgb, var(--rose-fill) 14%, transparent);
      `;
    case "honey":
      return css`
        color: var(--honey);
        background: color-mix(in srgb, var(--honey-fill) 18%, transparent);
      `;
    case "lilac":
      return css`
        color: var(--lilac);
        background: color-mix(in srgb, var(--lilac) 14%, transparent);
      `;
    case "mint":
      return css`
        color: var(--mint);
        background: rgba(159, 227, 199, 0.14);

        [data-theme="light"] & {
          color: var(--mint);
          background: rgba(30, 107, 82, 0.1);
        }
      `;
    default:
      return css`
        color: var(--ink-muted);
        border: 1px solid var(--hairline-strong);
      `;
  }
};

const UserBadge = styled.span<{ $type: string }>`
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  height: 22px;
  padding: 0 9px;
  border-radius: var(--r-pill);
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  text-transform: lowercase;
  ${(props) => badgeTone(BADGE_TONES[props.$type])}
`;

const EmptyState = styled(FadeUp)`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 12px;
  padding: 56px 24px;
  border-radius: var(--r-lg);
  border: 1px dashed var(--hairline-strong);
  text-align: center;
`;

const EmptyDescription = styled.p`
  max-width: 52ch;
  margin: 0;
  font-family: var(--font-sans);
  font-size: 16px;
  line-height: 1.65;
  color: var(--ink-muted);
`;

const FooterNote = styled.p`
  max-width: var(--col-prose);
  margin: clamp(56px, 7vw, 88px) 0 0;
  padding-top: 28px;
  border-top: 1px solid var(--hairline);
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.65;
  color: var(--ink-muted);
`;

const ShowMoreNote = styled.p`
  margin: 14px 0 0;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
`;
