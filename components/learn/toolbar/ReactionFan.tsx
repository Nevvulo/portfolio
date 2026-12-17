import { useQueryClient, useQuery as useRQ } from "@tanstack/react-query";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { Heart, Lightbulb, Smile, ThumbsUp } from "lucide-react";
import type React from "react";
import { useEffect, useRef, useState } from "react";
import styled, { css, keyframes } from "styled-components";
import { DUR, EASE_ARRAY } from "@/constants/motion";
import { addAnonymousReaction, toggleReaction } from "@/src/db/actions/blog";
import {
  getAnonymousReactionBudget,
  getMyReactions,
  getReactionCounts,
} from "@/src/db/actions/reactions";
import { useUser } from "@/src/lib/auth";

type ReactionType = "like" | "helpful" | "insightful";

/**
 * Text-safe accents (spec §2.2), so an icon or count painted in its reaction
 * colour holds contrast on the raised surface in both modes
 */
const REACTIONS: { type: ReactionType; icon: React.ReactNode; label: string; color: string }[] = [
  { type: "like", icon: <Heart size={16} />, label: "Like", color: "var(--rose)" },
  { type: "helpful", icon: <ThumbsUp size={16} />, label: "Helpful", color: "var(--lilac)" },
  { type: "insightful", icon: <Lightbulb size={16} />, label: "Insightful", color: "var(--honey)" },
];

/** A reaction colour at `percent` strength over whatever is behind it */
const tint = (color: string, percent: number) =>
  `color-mix(in srgb, ${color} ${percent}%, transparent)`;

const FAN_ENTER = { duration: DUR.hover / 1000, ease: EASE_ARRAY.silk };
const FAN_EXIT = { duration: DUR.exit / 1000, ease: EASE_ARRAY.exit };
/** Reduced motion: the fan only fades (spec §5.2) */
const FAN_FADE = { duration: DUR.micro / 1000, ease: "linear" as const };

interface ReactionFanProps {
  postId: number;
  isExpanded: boolean;
  onToggle: () => void;
  expandDirection?: "right" | "left";
}

// Track recent reactions for animation intensity
interface ReactionTracker {
  timestamps: number[];
  lastCount: Record<ReactionType, number>;
}

// Calculate animation intensity based on recent reaction velocity (0-1)
function getAnimationIntensity(timestamps: number[]): number {
  const now = Date.now();
  const windowMs = 3000; // 3 second window
  const recentCount = timestamps.filter((t) => now - t < windowMs).length;
  // Normalize: 1 reaction = 0.3, 5+ reactions = 1.0
  return Math.min(1, 0.3 + (recentCount - 1) * 0.175);
}

export function ReactionFan({
  postId,
  isExpanded,
  onToggle,
  expandDirection = "right",
}: ReactionFanProps) {
  const { isSignedIn } = useUser();
  const queryClient = useQueryClient();
  const reduceMotion = useReducedMotion() ?? false;
  const [isLoading, setIsLoading] = useState(false);
  const [clientIp, setClientIp] = useState<string | null>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Track reaction animations
  const [punchingTypes, setPunchingTypes] = useState<Record<ReactionType, number>>({
    like: 0,
    helpful: 0,
    insightful: 0,
  });
  const reactionTracker = useRef<ReactionTracker>({
    timestamps: [],
    lastCount: { like: 0, helpful: 0, insightful: 0 },
  });

  // Fetch client IP for anonymous reactions
  useEffect(() => {
    if (!isSignedIn) {
      fetch("/api/client-ip")
        .then((res) => res.json())
        .then((data) => setClientIp(data.ip))
        .catch(() => setClientIp(null));
    }
  }, [isSignedIn]);

  // Same query keys as ReactionBar, so both share one fetch and one cache
  const { data: counts } = useRQ({
    queryKey: ["reaction-counts", postId],
    queryFn: () => getReactionCounts(postId),
    staleTime: 5_000,
  });
  const { data: myReactions } = useRQ({
    queryKey: ["my-reactions", postId],
    queryFn: () => getMyReactions(postId),
    staleTime: 5_000,
    enabled: isSignedIn,
  });
  // Derive the active reaction type (the one with count > 0)
  const myReaction: ReactionType | null = myReactions
    ? ((["like", "helpful", "insightful"] as ReactionType[]).find((t) => myReactions[t] > 0) ??
      null)
    : null;
  const { data: anonymousReactions } = useRQ({
    queryKey: ["anon-reactions", postId, clientIp],
    queryFn: () => (clientIp ? getAnonymousReactionBudget(postId, clientIp) : null),
    enabled: !isSignedIn && !!clientIp,
    staleTime: 5_000,
  });

  const totalReactions = counts ? counts.like + counts.helpful + counts.insightful : 0;

  // Detect count changes and trigger punch animation
  useEffect(() => {
    if (!counts) return;

    const tracker = reactionTracker.current;
    const types: ReactionType[] = ["like", "helpful", "insightful"];

    for (const type of types) {
      const newCount = counts[type];
      const oldCount = tracker.lastCount[type];

      if (newCount > oldCount) {
        // Count increased - trigger punch animation
        tracker.timestamps.push(Date.now());
        // Keep only recent timestamps
        tracker.timestamps = tracker.timestamps.filter((t) => Date.now() - t < 5000);

        const intensity = getAnimationIntensity(tracker.timestamps);
        setPunchingTypes((prev) => ({ ...prev, [type]: intensity }));

        // Clear animation after duration
        setTimeout(() => {
          setPunchingTypes((prev) => ({ ...prev, [type]: 0 }));
        }, 500);
      }

      tracker.lastCount[type] = newCount;
    }
  }, [counts]);

  // Allow reactions - backend handles rate limiting
  // For anonymous: check if we have remaining budget (or haven't loaded yet, optimistically allow)
  const anonHasBudget = !anonymousReactions || anonymousReactions.postRemaining > 0;
  const canReact = isSignedIn || anonHasBudget;

  const handleReact = async (type: ReactionType) => {
    if (isLoading) return;
    setIsLoading(true);
    try {
      if (isSignedIn) {
        await toggleReaction(postId, type);
      } else {
        let ip = clientIp;
        if (!ip) {
          try {
            const res = await fetch("/api/client-ip");
            const data = await res.json();
            ip = data.ip;
            setClientIp(ip);
          } catch {
            // If IP fetch fails, still try
          }
        }
        if (ip) {
          await addAnonymousReaction(postId, type, ip);
        }
      }
      // Invalidate reaction queries to refetch
      queryClient.invalidateQueries({ queryKey: ["reaction-counts", postId] });
      queryClient.invalidateQueries({ queryKey: ["my-reactions", postId] });
      queryClient.invalidateQueries({ queryKey: ["reaction-budget", postId] });
      queryClient.invalidateQueries({ queryKey: ["anon-reactions", postId] });
    } catch (error) {
      console.error("Failed to react:", error);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <Container ref={containerRef} onMouseLeave={() => isExpanded && onToggle()}>
      <HoverArea $expandDirection={expandDirection} $isExpanded={isExpanded} />
      <TriggerButton
        onClick={onToggle}
        onMouseEnter={() => !isExpanded && onToggle()}
        $hasReaction={!!myReaction}
        $reactionColor={
          myReaction ? REACTIONS.find((r) => r.type === myReaction)?.color : undefined
        }
        whileHover={reduceMotion ? undefined : { scale: 1.08 }}
        whileTap={reduceMotion ? undefined : { scale: 0.95 }}
        transition={FAN_ENTER}
        title="React to this post"
      >
        <Smile size={18} />
        {totalReactions > 0 && <Badge>{totalReactions > 99 ? "99+" : totalReactions}</Badge>}
      </TriggerButton>

      <AnimatePresence>
        {isExpanded && (
          <FanContainer
            initial={{ opacity: 0 }}
            animate={{ opacity: 1, transition: reduceMotion ? FAN_FADE : FAN_ENTER }}
            exit={{ opacity: 0, transition: reduceMotion ? FAN_FADE : FAN_EXIT }}
            $expandDirection={expandDirection}
          >
            {REACTIONS.map((reaction, index) => {
              const count = counts?.[reaction.type] ?? 0;
              const isActive = myReaction === reaction.type;
              const xOffset = expandDirection === "left" ? -(index * 44) : index * 44;
              // Each button rests at its slot; the slide in from the trigger is motion only
              const tuckedX = reduceMotion ? xOffset : expandDirection === "left" ? 8 : -8;
              const tuckedScale = reduceMotion ? 1 : 0.8;
              const stepDelay = reduceMotion ? 0 : index * 0.03;

              const punchIntensity = punchingTypes[reaction.type];

              return (
                <ReactionButton
                  key={reaction.type}
                  onClick={() => handleReact(reaction.type)}
                  disabled={!canReact || isLoading}
                  $color={reaction.color}
                  $isActive={isActive}
                  $expandDirection={expandDirection}
                  custom={index}
                  initial={{ opacity: 0, x: tuckedX, scale: tuckedScale }}
                  animate={{
                    opacity: 1,
                    x: xOffset,
                    scale: 1,
                    transition: { ...(reduceMotion ? FAN_FADE : FAN_ENTER), delay: stepDelay },
                  }}
                  exit={{
                    opacity: 0,
                    x: tuckedX,
                    scale: tuckedScale,
                    transition: reduceMotion ? FAN_FADE : FAN_EXIT,
                  }}
                  transition={FAN_ENTER}
                  whileHover={reduceMotion ? undefined : { scale: 1.15 }}
                  whileTap={reduceMotion ? undefined : { scale: 0.9 }}
                  title={`${reaction.label}${count > 0 ? ` (${count})` : ""}`}
                >
                  {reaction.icon}
                  {count > 0 && (
                    <ReactionCount
                      $color={reaction.color}
                      $isPunching={punchIntensity > 0}
                      $intensity={punchIntensity}
                    >
                      {count}
                    </ReactionCount>
                  )}
                </ReactionButton>
              );
            })}
          </FanContainer>
        )}
      </AnimatePresence>
    </Container>
  );
}

const Container = styled.div`
  position: relative;
  display: flex;
  align-items: center;
`;

// Invisible hover area that bridges the gap between trigger and fan
const HoverArea = styled.div<{ $expandDirection: "right" | "left"; $isExpanded: boolean }>`
  position: absolute;
  top: 50%;
  transform: translateY(-50%);
  height: 48px;
  pointer-events: ${(props) => (props.$isExpanded ? "auto" : "none")};
  ${(props) =>
    props.$expandDirection === "left" ? `right: 0; width: 200px;` : `left: 0; width: 200px;`}
`;

const TriggerButton = styled(m.button)<{
  $hasReaction: boolean;
  $reactionColor?: string;
}>`
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  width: 40px;
  height: 40px;
  border: none;
  border-radius: var(--r-sm);
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk);

  background: ${(props) =>
    props.$hasReaction && props.$reactionColor
      ? tint(props.$reactionColor, 13)
      : "color-mix(in srgb, var(--bg-raised) 94%, transparent)"};

  border: 1px solid
    ${(props) =>
      props.$hasReaction && props.$reactionColor
        ? tint(props.$reactionColor, 27)
        : "var(--hairline)"};

  color: ${(props) =>
    props.$hasReaction && props.$reactionColor ? props.$reactionColor : "var(--ink-muted)"};

  &:hover {
    background: color-mix(in srgb, var(--rose-fill) 15%, transparent);
    border-color: color-mix(in srgb, var(--rose) 45%, transparent);
    color: var(--rose);
  }
`;

const Badge = styled.span`
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  background: var(--rose-fill);
  border-radius: var(--r-pill);
  font-family: var(--font-sans);
  font-size: 10px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--on-candy);
  display: flex;
  align-items: center;
  justify-content: center;
`;

const FanContainer = styled(m.div)<{ $expandDirection: "right" | "left" }>`
  position: absolute;
  ${(props) => (props.$expandDirection === "left" ? "right: 100%;" : "left: 100%;")}
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  ${(props) => (props.$expandDirection === "left" ? "margin-right: 8px;" : "margin-left: 8px;")}
  padding: 6px 10px;
  background: color-mix(in srgb, var(--bg-raised) 95%, transparent);
  border: 1px solid var(--hairline);
  border-radius: var(--r-pill);
  box-shadow: var(--surface-shadow);
  z-index: 10;
`;

const ReactionButton = styled(m.button)<{
  $color: string;
  $isActive: boolean;
  $expandDirection: "right" | "left";
}>`
  display: flex;
  align-items: center;
  justify-content: center;
  position: absolute;
  ${(props) => (props.$expandDirection === "left" ? "right: 10px;" : "left: 10px;")}
  width: 36px;
  height: 36px;
  border: none;
  border-radius: 50%;
  cursor: pointer;
  transition: background 0.15s var(--ease-silk), border-color 0.15s var(--ease-silk);

  background: ${(props) =>
    props.$isActive ? tint(props.$color, 20) : "color-mix(in srgb, var(--ink) 8%, transparent)"};
  border: 2px solid
    ${(props) => (props.$isActive ? props.$color : "transparent")};
  color: ${(props) => (props.$isActive ? props.$color : "var(--ink-muted)")};

  &:hover:not(:disabled) {
    background: ${(props) => tint(props.$color, 27)};
    color: ${(props) => props.$color};
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }
`;

// Punch animation keyframes - scales up and moves up, then settles back
const punchAnimation = keyframes`
  0% {
    transform: scale(1) translateY(0);
  }
  25% {
    transform: scale(var(--punch-scale)) translateY(var(--punch-y));
  }
  50% {
    transform: scale(calc(var(--punch-scale) * 0.9)) translateY(calc(var(--punch-y) * 0.6));
  }
  100% {
    transform: scale(1) translateY(0);
  }
`;

const ReactionCount = styled.span<{
  $color: string;
  $isPunching?: boolean;
  $intensity?: number;
}>`
  position: absolute;
  bottom: -2px;
  right: -2px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  background: ${(props) => props.$color};
  border-radius: var(--r-pill);
  font-size: 9px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
  /* the page base reads on every text-safe accent, in both modes */
  color: var(--bg);
  display: flex;
  align-items: center;
  justify-content: center;

  /* Punch animation with intensity-based values */
  --punch-scale: ${(props) => 1 + (props.$intensity || 0) * 0.5};
  --punch-y: ${(props) => -4 - (props.$intensity || 0) * 8}px;

  ${(props) =>
    props.$isPunching &&
    css`
      animation: ${punchAnimation} 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
    `}

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

export default ReactionFan;
