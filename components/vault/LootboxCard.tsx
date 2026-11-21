import styled, { keyframes } from "styled-components";

interface LootboxCardProps {
  lootbox: {
    _id: string;
    displayName: string;
    boxStyle: string;
    deliveredAt: number;
    isOpened: boolean;
  };
  onClick: () => void;
}

const BOX_EMOJIS: Record<string, string> = {
  mystery_box: "🎁",
  chest: "🧰",
  envelope: "✉️",
  crate: "📦",
};

export function LootboxCard({ lootbox, onClick }: LootboxCardProps) {
  return (
    <Card onClick={onClick}>
      <BoxIcon>{BOX_EMOJIS[lootbox.boxStyle] || "🎁"}</BoxIcon>
      <BoxName>{lootbox.displayName}</BoxName>
      <BoxHint>Click to open</BoxHint>
      <Shimmer />
    </Card>
  );
}

const shimmer = keyframes`
  0% { transform: translateX(-100%); }
  100% { transform: translateX(100%); }
`;

const wobble = keyframes`
  0%, 100% { transform: rotate(0deg); }
  25% { transform: rotate(-3deg); }
  75% { transform: rotate(3deg); }
`;

const Card = styled.div`
  position: relative;
  background: linear-gradient(135deg, color-mix(in srgb, var(--lilac) 15%, transparent) 0%, color-mix(in srgb, var(--lilac) 10%, transparent) 100%);
  border: 1px solid color-mix(in srgb, var(--lilac) 30%, transparent);
  border-radius: var(--r-md);
  padding: 24px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  cursor: pointer;
  overflow: hidden;
  transition:
    transform var(--dur-hover) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk);

  /* lilac glow, pre-painted; only its opacity animates */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 32px color-mix(in srgb, var(--lilac) 30%, transparent);
    opacity: 0;
    transition: opacity var(--dur-hover) var(--ease-silk);
    pointer-events: none;
  }

  @media (hover: hover) {
    &:hover {
      border-color: color-mix(in srgb, var(--lilac) 60%, transparent);
      transform: translateY(-4px);
    }

    &:hover::after {
      opacity: 1;
    }
  }

  @media (hover: hover) and (prefers-reduced-motion: no-preference) {
    &:hover > div:first-child {
      animation: ${wobble} 0.5s ease-in-out;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover {
      transform: none;
    }
  }
`;

const BoxIcon = styled.div`
  font-size: 48px;
  line-height: 1;
`;

const BoxName = styled.div`
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
  text-align: center;
`;

const BoxHint = styled.div`
  font-size: 11px;
  color: var(--ink-faint);
`;

const Shimmer = styled.div`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: linear-gradient(
    90deg,
    transparent 0%,
    color-mix(in srgb, var(--lilac) 8%, transparent) 50%,
    transparent 100%
  );
  animation: ${shimmer} 3s ease-in-out infinite;
  pointer-events: none;
`;
