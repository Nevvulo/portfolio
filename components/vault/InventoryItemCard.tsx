import { Sparkles } from "lucide-react";
import styled from "styled-components";
import { RARITY_COLORS, type Rarity } from "../../constants/rarity";

interface InventoryItemCardProps {
  item: {
    name: string;
    description: string;
    rarity: string;
    type: string;
    iconUrl?: string | null;
  };
  quantity?: number;
  isUsed?: boolean;
  onClick?: () => void;
}

export function InventoryItemCard({ item, quantity, isUsed, onClick }: InventoryItemCardProps) {
  const rarity = item.rarity as Rarity;
  const rarityConfig = RARITY_COLORS[rarity] || RARITY_COLORS.common;

  return (
    <Card onClick={onClick} $glowColor={rarityConfig.color} $isUsed={isUsed}>
      <RarityBorder $gradient={rarityConfig.gradient} />
      <CardContent>
        {item.iconUrl ? (
          <IconImage src={item.iconUrl} alt={item.name} />
        ) : (
          <IconPlaceholder $color={rarityConfig.color}>
            <Sparkles size={24} />
          </IconPlaceholder>
        )}
        <ItemInfo>
          <ItemName>{item.name}</ItemName>
          <ItemType>{item.type}</ItemType>
        </ItemInfo>
        <RarityLabel $color={rarityConfig.color}>{rarityConfig.label}</RarityLabel>
        {quantity && quantity > 1 && <QuantityBadge>x{quantity}</QuantityBadge>}
        {isUsed && <UsedOverlay>Used</UsedOverlay>}
      </CardContent>
    </Card>
  );
}

const Card = styled.div<{ $glowColor: string; $isUsed?: boolean }>`
  position: relative;
  background: color-mix(in srgb, var(--ink) 3%, transparent);
  border: 1px solid var(--hairline);
  border-radius: var(--r-sm);
  overflow: hidden;
  cursor: pointer;
  transition: transform var(--dur-hover) var(--ease-silk);
  opacity: ${(p) => (p.$isUsed ? 0.5 : 1)};

  /* rarity glow, pre-painted; only its opacity animates */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 24px ${(p) => p.$glowColor}33;
    opacity: 0;
    transition: opacity var(--dur-hover) var(--ease-silk);
    pointer-events: none;
  }

  @media (hover: hover) {
    &:hover {
      transform: translateY(-2px);
    }

    &:hover::after {
      opacity: 1;
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover {
      transform: none;
    }
  }
`;

const RarityBorder = styled.div<{ $gradient: string }>`
  height: 3px;
  background: ${(p) => p.$gradient};
`;

const CardContent = styled.div`
  padding: 16px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  position: relative;
`;

const IconImage = styled.img`
  width: 56px;
  height: 56px;
  border-radius: var(--r-sm);
  object-fit: cover;
`;

const IconPlaceholder = styled.div<{ $color: string }>`
  width: 56px;
  height: 56px;
  border-radius: var(--r-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${(p) => p.$color}22;
  color: ${(p) => p.$color};
`;

const ItemInfo = styled.div`
  text-align: center;
`;

const ItemName = styled.div`
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
`;

const ItemType = styled.div`
  font-size: 11px;
  color: var(--ink-faint);
  text-transform: capitalize;
`;

const RarityLabel = styled.div<{ $color: string }>`
  font-size: 11px;
  font-weight: 600;
  text-transform: lowercase;
  color: ${(p) => p.$color};
`;

const QuantityBadge = styled.div`
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 2px 6px;
  background: color-mix(in srgb, var(--lilac) 30%, transparent);
  border-radius: var(--r-xs);
  font-size: 11px;
  font-weight: 600;
  color: var(--ink);
`;

const UsedOverlay = styled.div`
  position: absolute;
  top: 8px;
  right: 8px;
  padding: 2px 8px;
  background: rgba(0, 0, 0, 0.6);
  border-radius: var(--r-xs);
  font-size: 11px;
  font-weight: 600;
  color: rgba(255, 255, 255, 0.7);
  text-transform: lowercase;
`;
