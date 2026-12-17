import { SignInButton, UserButton, useUser } from "@/src/lib/auth";
import { useQuery as useRQ } from "@tanstack/react-query";
import { useId } from "react";
import styled, { keyframes } from "styled-components";
import { getMyExperience } from "@/src/db/actions/experience";

interface UserInfoCardProps {
  className?: string;
}

export function UserInfoCard({ className }: UserInfoCardProps) {
  const { isSignedIn, user, isLoaded } = useUser();
  const { data: experienceData } = useRQ({
    queryKey: ["myExperience"],
    queryFn: () => getMyExperience(),
    staleTime: 30_000,
    enabled: isSignedIn,
  });

  if (!isLoaded) {
    return (
      <CardContainer className={className}>
        <LoadingState />
      </CardContainer>
    );
  }

  if (!isSignedIn) {
    return (
      <CardContainer className={className}>
        <SignedOutState />
      </CardContainer>
    );
  }

  const level = experienceData?.level ?? 1;
  const currentXp = experienceData?.currentXp ?? 0;
  const xpForNextLevel = experienceData?.xpForNextLevel ?? 10;
  const progressPercent = experienceData?.progressPercent ?? 0;
  return (
    <CardContainer className={className}>
      <CardContent>
        <CircularProgress progress={progressPercent}>
          <AvatarWrapper>
            <UserButton
              appearance={{
                elements: {
                  avatarBox: {
                    width: 32,
                    height: 32,
                  },
                  userButtonPopoverCard: {
                    pointerEvents: "auto",
                  },
                },
              }}
            />
          </AvatarWrapper>
        </CircularProgress>

        <DisplayName>{user?.firstName || user?.username || "User"}</DisplayName>

        <XpDisplay>
          <LevelText>lv {level}</LevelText>
          <XpNumbers>
            {currentXp}/{xpForNextLevel}
          </XpNumbers>
        </XpDisplay>
      </CardContent>
    </CardContainer>
  );
}

function LoadingState() {
  return (
    <LoadingContainer>
      <LoadingAvatar />
      <LoadingText />
    </LoadingContainer>
  );
}

/* Signed out: one quiet button in the house voice, nothing more */
function SignedOutState() {
  return (
    <SignInButton mode="modal">
      <SignInBtn>log in to earn xp</SignInBtn>
    </SignInButton>
  );
}

// Circular progress SVG component
function CircularProgress({ progress, children }: { progress: number; children: React.ReactNode }) {
  const radius = 20;
  const circumference = 2 * Math.PI * radius;
  const offset = circumference - (progress / 100) * circumference;
  const gradientId = `xpGradient-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;

  return (
    <ProgressContainer>
      <ProgressSvg viewBox="0 0 48 48" aria-hidden>
        {/* Background circle */}
        <TrackCircle cx="24" cy="24" r={radius} fill="none" strokeWidth="3" />
        {/* Progress circle */}
        <ProgressCircle
          cx="24"
          cy="24"
          r={radius}
          fill="none"
          stroke={`url(#${gradientId})`}
          strokeWidth="3"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={offset}
        />
        <defs>
          <linearGradient id={gradientId} x1="0%" y1="0%" x2="100%" y2="100%">
            <GradientStop offset="0%" $tone="rose" />
            <GradientStop offset="100%" $tone="lilac" />
          </linearGradient>
        </defs>
      </ProgressSvg>
      <AvatarCenter>{children}</AvatarCenter>
    </ProgressContainer>
  );
}

// Styled Components

/* No box: signed out it is a quiet button; signed in, a hairline pill */
const CardContainer = styled.div`
  flex-shrink: 0;
  width: fit-content;
  max-width: 100%;

  /* nothing to show (e.g. no sign-in available): take no slot in the row */
  &:empty {
    display: none;
  }
`;

const CardContent = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 4px 14px 4px 4px;
  border: 1px solid var(--hairline);
  border-radius: var(--r-pill);
`;

const ProgressContainer = styled.div`
  position: relative;
  width: 48px;
  height: 48px;
  flex-shrink: 0;
`;

const ProgressSvg = styled.svg`
  position: absolute;
  top: 0;
  left: 0;
  transform: rotate(-90deg);
`;

const TrackCircle = styled.circle`
  stroke: var(--hairline);
`;

const GradientStop = styled.stop<{ $tone: "rose" | "lilac" }>`
  stop-color: ${(p) => (p.$tone === "rose" ? "var(--rose-fill)" : "var(--lilac)")};
`;

const ProgressCircle = styled.circle`
  transition: stroke-dashoffset 0.5s var(--ease-silk);
`;

const AvatarCenter = styled.div`
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
`;

const AvatarWrapper = styled.div`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  overflow: hidden;
`;

const XpDisplay = styled.div`
  display: flex;
  align-items: baseline;
  gap: 6px;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-variant-numeric: tabular-nums;
`;

const XpNumbers = styled.div`
  font-weight: 500;
  color: var(--ink-faint);
`;

const LevelText = styled.div`
  font-weight: 600;
  color: var(--rose);
`;

const DisplayName = styled.div`
  font-size: 15px;
  font-weight: 600;
  color: var(--ink);
  font-family: var(--font-sans);
`;

// Loading state styles
const pulse = keyframes`
  0%, 100% { opacity: 0.4; }
  50% { opacity: 0.8; }
`;

const LoadingContainer = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const LoadingAvatar = styled.div`
  width: 48px;
  height: 48px;
  border-radius: 50%;
  background: var(--hairline);
  animation: ${pulse} 1.5s var(--ease-sway) infinite;
  flex-shrink: 0;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const LoadingText = styled.div`
  width: 80px;
  height: 16px;
  border-radius: var(--r-xs);
  background: var(--hairline);
  animation: ${pulse} 1.5s var(--ease-sway) infinite;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

// Signed out state styles
const SignInBtn = styled.button`
  position: relative;
  min-height: 32px;
  padding: 0;
  border: 0;
  background: none;
  font-family: var(--font-sans);
  font-size: 14px;
  font-weight: 500;
  text-transform: lowercase;
  color: var(--ink-muted);
  cursor: pointer;
  transition: color var(--dur-micro) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      color: var(--ink);
    }
  }
`;

export default UserInfoCard;
