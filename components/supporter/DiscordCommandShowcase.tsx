import {
  Award,
  BadgeCheck,
  Bell,
  Image,
  type LucideIcon,
  Palette,
  Search,
  ShoppingBag,
  Terminal,
  Trophy,
  User,
  Zap,
} from "lucide-react";
import styled, { css } from "styled-components";

const NEVI_AVATAR =
  "https://cdn.discordapp.com/avatars/1448561530428985364/7245e8d45db3af9a800e48dbbd190f0b.png?size=128";

/** Adds @Nevi to a Discord server; the page renders it as a site button under the mock */
export const NEVI_INVITE_URL = "https://discord.com/oauth2/authorize?client_id=1448561530428985364";

interface CommandPerk {
  command: string;
  description: string;
  options?: { name: string; required: boolean }[];
  freeTier?: string;
  superLegend?: string;
  superLegend2?: string;
  isExclusive?: boolean;
  highlight?: boolean;
  icon?: LucideIcon;
}

const GLOBAL_PERKS = [
  {
    title: "Increased daily limits",
    description: "10x-20x more uses on premium commands",
    icon: Zap,
  },
  {
    title: "Exclusive badges",
    description: "Super Legend I & II profile badges",
    icon: BadgeCheck,
  },
  {
    title: "Credits recognition",
    description: "Featured in /credits command",
    icon: Trophy,
  },
];

const COMMANDS: CommandPerk[] = [
  {
    command: "/read",
    description: "Scrape & convert any URL to readable markdown",
    options: [{ name: "url", required: true }],
    freeTier: "1/day",
    superLegend: "10/day",
    superLegend2: "20/day",
    highlight: true,
    icon: Image,
  },
  {
    command: "/search",
    description: "Search the web and get instant results",
    options: [{ name: "query", required: true }],
    freeTier: "1/day",
    superLegend: "10/day",
    superLegend2: "20/day",
    highlight: true,
    icon: Search,
  },
  {
    command: "/profile",
    description: "View profiles with animated backgrounds & supporter badges",
    options: [{ name: "user", required: false }],
    superLegend: "Animated backgrounds",
    superLegend2: "Premium animations",
    icon: User,
  },
  {
    command: "/badges",
    description: "Exclusive supporter badges displayed on your profile",
    superLegend: "Super Legend badge",
    superLegend2: "Super Legend II badge",
    icon: Award,
  },
  {
    command: "/shop",
    description: "Access exclusive items & create unlimited custom server items",
    freeTier: "Basic items only",
    superLegend: "Exclusive items + 50 custom",
    superLegend2: "All items + unlimited custom",
    icon: ShoppingBag,
  },
  {
    command: "/customcmd",
    description: "Create custom commands with economy variable access",
    freeTier: "10 commands",
    superLegend: "50 commands + economy vars",
    superLegend2: "Unlimited + all variables",
    icon: Terminal,
  },
  {
    command: "/twitch",
    description: "Twitch stream notifications for your server",
    freeTier: "3 subscriptions",
    superLegend: "10 subscriptions",
    superLegend2: "25 subscriptions",
    icon: Bell,
  },
  {
    command: "/youtube",
    description: "YouTube channel notifications for your server",
    freeTier: "3 subscriptions",
    superLegend: "10 subscriptions",
    superLegend2: "25 subscriptions",
    icon: Bell,
  },
  {
    command: "/credits",
    description: "See every supporter, including you.",
    superLegend: "Listed in Tier I section",
    superLegend2: "Listed in Tier II section",
    icon: Trophy,
  },
  {
    command: "/link",
    description: "Link your nev.so account to unlock all perks",
    isExclusive: true,
    icon: Zap,
  },
];

export function DiscordCommandShowcase() {
  return (
    <ShowcaseContainer>
      <SectionHeader>
        <BotAvatar src={NEVI_AVATAR} alt="Nevi Bot" />
        <HeaderContent>
          <BotName>
            @Nevi <BotTag>bot</BotTag>
          </BotName>
          <BotDescription>Exclusive Super Legend command perks</BotDescription>
        </HeaderContent>
      </SectionHeader>

      {/* Global Perks Banner */}
      <GlobalPerksBar>
        {GLOBAL_PERKS.map((perk) => {
          const IconComponent = perk.icon;
          return (
            <GlobalPerk key={perk.title}>
              <PerkIconWrapper>
                <IconComponent size={18} />
              </PerkIconWrapper>
              <PerkInfo>
                <PerkTitle>{perk.title}</PerkTitle>
                <PerkDesc>{perk.description}</PerkDesc>
              </PerkInfo>
            </GlobalPerk>
          );
        })}
      </GlobalPerksBar>

      {/* Decorations Banner */}
      <DecorationsBanner>
        <Palette size={16} />
        <span>Custom decorations & badges displayed throughout the bot</span>
      </DecorationsBanner>

      {/* Super Legend Exclusive Commands */}
      <CommandSection>
        <CommandSectionTitle>Super Legend command perks</CommandSectionTitle>
        <CommandList>
          {COMMANDS.map((cmd) => {
            const IconComponent = cmd.icon;
            return (
              <CommandItem key={cmd.command} $highlight={cmd.highlight}>
                <CommandLeft>
                  <CommandAvatar src={NEVI_AVATAR} alt="" />
                  <CommandInfo>
                    <CommandName>
                      {cmd.command}
                      {cmd.options?.map((opt) => (
                        <CommandOption key={opt.name} $required={opt.required}>
                          {opt.name}
                        </CommandOption>
                      ))}
                      {cmd.isExclusive && <ExclusiveTag>required</ExclusiveTag>}
                    </CommandName>
                    <CommandDesc>{cmd.description}</CommandDesc>
                    {(cmd.freeTier || cmd.superLegend || cmd.superLegend2) && (
                      <TierComparison>
                        {cmd.freeTier && (
                          <TierBadge $tier="free">
                            <TierLabel>Free</TierLabel>
                            <TierValue>{cmd.freeTier}</TierValue>
                          </TierBadge>
                        )}
                        {cmd.superLegend && (
                          <TierBadge $tier="tier1">
                            <TierLabel>
                              <span className="visually-hidden">Super Legend </span>I
                            </TierLabel>
                            <TierValue>{cmd.superLegend}</TierValue>
                          </TierBadge>
                        )}
                        {cmd.superLegend2 && (
                          <TierBadge $tier="tier2">
                            <TierLabel>
                              <span className="visually-hidden">Super Legend </span>II
                            </TierLabel>
                            <TierValue>{cmd.superLegend2}</TierValue>
                          </TierBadge>
                        )}
                      </TierComparison>
                    )}
                  </CommandInfo>
                </CommandLeft>
                {IconComponent && (
                  <CommandIconWrapper>
                    <IconComponent size={16} />
                  </CommandIconWrapper>
                )}
              </CommandItem>
            );
          })}
        </CommandList>
      </CommandSection>
    </ShowcaseContainer>
  );
}

/*
 * A faithful Discord mock (a "screenshot" of the bot), drawn in Discord's own
 * palette: its dark theme on the dark site and its light theme on the light
 * site, so it never sits as a dark slab on a light page. The palette keys off
 * html[data-theme] (set before first paint), never the styled-components
 * theme, so light visitors get it from the first frame. Solid fills only (the
 * spec's gradient allow-list); the frame follows the site (--r-lg, static
 * surface shadow).
 */
const discordDark = css`
  --dc-frame: #2b2d31;
  --dc-row: #313338;
  --dc-row-hover: #383a40;
  --dc-line: #3f4147;
  --dc-chip: #4e5058;
  --dc-chip-line: #5c5f66;
  --dc-text: #f2f3f5;
  --dc-muted: #b5bac1;
  --dc-faint: #80848e;
  --dc-gold: #f7be5c;
  --dc-icon-wash: rgba(255, 255, 255, 0.05);
`;

const discordLight = css`
  --dc-frame: #f2f3f5;
  --dc-row: #ffffff;
  --dc-row-hover: #ebedef;
  --dc-line: #e3e5e8;
  --dc-chip: #e3e5e8;
  --dc-chip-line: #d4d7dc;
  --dc-text: #313338;
  --dc-muted: #4e5058;
  --dc-faint: #5c5e66;
  --dc-gold: #8a5300;
  --dc-icon-wash: rgba(6, 6, 7, 0.05);
`;

const BLURPLE = "#5865f2";

const ShowcaseContainer = styled.div`
  ${discordDark}

  [data-theme="light"] & {
    ${discordLight}
  }

  /* the tokens' fallback for a missing attribute (styles/tokens.css) */
  @media (prefers-color-scheme: light) and (scripting: enabled) {
    :root:not([data-theme]) & {
      ${discordLight}
    }
  }

  background: var(--dc-frame);
  border-radius: var(--r-lg);
  overflow: hidden;
  border: 1px solid var(--dc-line);
  box-shadow: var(--surface-shadow);
`;

const SectionHeader = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 16px 20px;
  background: ${BLURPLE};
`;

const BotAvatar = styled.img`
  width: 48px;
  height: 48px;
  border-radius: 50%;
  border: 3px solid rgba(255, 255, 255, 0.2);
`;

const HeaderContent = styled.div`
  flex: 1;
`;

const BotName = styled.div`
  font-family: var(--font-sans);
  font-weight: 700;
  font-size: 18px;
  color: #fff;
  display: flex;
  align-items: center;
  gap: 8px;
`;

/* white on blurple, so it reads on the solid header */
const BotTag = styled.span`
  font-size: 11px;
  font-weight: 600;
  line-height: 1.3;
  padding: 1px 6px;
  background: #fff;
  border-radius: 4px;
  color: #4752c4;
`;

const BotDescription = styled.div`
  font-family: var(--font-sans);
  font-size: 13px;
  color: #fff;
  margin-top: 2px;
`;

const GlobalPerksBar = styled.div`
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 1px;
  background: var(--dc-line);
  border-bottom: 1px solid var(--dc-line);

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
  }
`;

const GlobalPerk = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 12px 16px;
  background: var(--dc-row);
`;

const PerkIconWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: rgba(247, 190, 92, 0.15);
  color: var(--dc-gold);
  flex-shrink: 0;
`;

const PerkInfo = styled.div``;

const PerkTitle = styled.div`
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: 12px;
  color: var(--dc-text);
`;

const PerkDesc = styled.div`
  font-family: var(--font-sans);
  font-size: 11px;
  color: var(--dc-muted);
`;

const DecorationsBanner = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  padding: 10px 16px;
  background: rgba(247, 190, 92, 0.12);
  border-bottom: 1px solid var(--dc-line);
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 500;
  color: var(--dc-gold);
`;

const CommandSection = styled.div`
  padding: 16px 20px;
`;

const CommandSectionTitle = styled.h3`
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: 13px;
  color: var(--dc-muted);
  margin: 0 0 12px 0;
`;

const CommandList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const CommandItem = styled.div<{ $highlight?: boolean }>`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  padding: 12px;
  background: ${(props) => (props.$highlight ? "rgba(88, 101, 242, 0.15)" : "var(--dc-row)")};
  border-radius: 8px;
  border: 1px solid ${(props) => (props.$highlight ? "rgba(88, 101, 242, 0.3)" : "transparent")};
  transition: background-color var(--dur-micro) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      background: ${(props) =>
        props.$highlight ? "rgba(88, 101, 242, 0.2)" : "var(--dc-row-hover)"};
    }
  }
`;

const CommandLeft = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 12px;
  flex: 1;
`;

const CommandAvatar = styled.img`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  flex-shrink: 0;
`;

const CommandInfo = styled.div`
  flex: 1;
  min-width: 0;
`;

const CommandName = styled.div`
  font-family: var(--font-mono);
  font-weight: 600;
  font-size: 14px;
  color: var(--dc-text);
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 6px;
`;

const CommandOption = styled.span<{ $required: boolean }>`
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 500;
  padding: 2px 8px;
  border-radius: 4px;
  background: ${(props) => (props.$required ? BLURPLE : "var(--dc-chip)")};
  color: ${(props) => (props.$required ? "#fff" : "var(--dc-muted)")};
`;

const ExclusiveTag = styled.span`
  font-family: var(--font-sans);
  font-size: 10px;
  font-weight: 700;
  padding: 2px 6px;
  border-radius: 4px;
  background: #f7be5c;
  color: #1a1a1a;
`;

const CommandDesc = styled.div`
  font-family: var(--font-sans);
  font-size: 12px;
  color: var(--dc-muted);
  margin-top: 4px;
`;

const TierComparison = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 10px;
`;

const TierBadge = styled.div<{ $tier: "free" | "tier1" | "tier2" }>`
  display: flex;
  align-items: center;
  gap: 6px;
  padding: 4px 10px;
  border-radius: 6px;
  background: ${(props) =>
    props.$tier === "free"
      ? "var(--dc-chip)"
      : props.$tier === "tier1"
        ? "rgba(247, 190, 92, 0.15)"
        : "rgba(230, 126, 34, 0.2)"};
  border: 1px solid
    ${(props) =>
      props.$tier === "free"
        ? "var(--dc-chip-line)"
        : props.$tier === "tier1"
          ? "rgba(247, 190, 92, 0.3)"
          : "rgba(230, 126, 34, 0.4)"};
`;

const TierLabel = styled.span`
  font-family: var(--font-sans);
  font-size: 10px;
  font-weight: 600;
  color: var(--dc-muted);
`;

const TierValue = styled.span`
  font-family: var(--font-mono);
  font-size: 11px;
  font-weight: 700;
  color: var(--dc-text);
`;

const CommandIconWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 8px;
  background: var(--dc-icon-wash);
  color: var(--dc-faint);
  flex-shrink: 0;
`;
