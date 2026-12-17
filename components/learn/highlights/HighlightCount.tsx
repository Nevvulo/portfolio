import { m } from "framer-motion";
import { Highlighter } from "lucide-react";
import styled from "styled-components";

interface HighlightCountProps {
  /** Total number of highlights */
  count: number;
  /** Number of unique users who highlighted */
  uniqueUsers?: number;
  /** Click handler to open modal */
  onClick: () => void;
  /** Whether to show in compact mode */
  compact?: boolean;
}

/**
 * Badge showing highlight count, displayed in the hero section
 * next to the ReactionBar. iOS 26 Liquid Glass styling.
 */
export function HighlightCount({
  count,
  uniqueUsers,
  onClick,
  compact = false,
}: HighlightCountProps) {
  if (count === 0) return null;

  return (
    <GlassButton
      onClick={onClick}
      whileTap={{ scale: 0.92 }}
      transition={{ type: "spring", stiffness: 400, damping: 20 }}
      title={`${count} highlight${count !== 1 ? "s" : ""} from ${uniqueUsers || count} reader${(uniqueUsers || count) !== 1 ? "s" : ""}`}
    >
      <IconCircle
        $compact={compact}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        transition={{ type: "spring", stiffness: 400, damping: 20 }}
      >
        <Highlighter size={compact ? 16 : 20} />
      </IconCircle>
      <Count>{count}</Count>
    </GlassButton>
  );
}

const GlassButton = styled(m.button)`
  position: relative;
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 0;
  background: transparent;
  border: none;
  cursor: pointer;
  user-select: none;
  -webkit-user-select: none;
  touch-action: manipulation;
`;

const IconCircle = styled(m.div)<{ $compact?: boolean }>`
  width: ${(props) => (props.$compact ? "40px" : "48px")};
  height: ${(props) => (props.$compact ? "40px" : "48px")};
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;

  /* iOS 26 Liquid Glass */
  background: color-mix(in srgb, var(--ink) 6%, transparent);
  border: 1px solid var(--hairline-strong);
  box-shadow:
    0 4px 16px rgba(0, 0, 0, 0.1),
    inset 0 1px 0 rgba(255, 255, 255, 0.15);

  transition:
    color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);
  color: var(--ink-muted);

  /* Hover glow - purple for highlights */
  ${GlassButton}:hover & {
    background: color-mix(in srgb, var(--ink) 12%, transparent);
    box-shadow:
      0 4px 20px rgba(0, 0, 0, 0.15),
      0 0 20px color-mix(in srgb, var(--rose) 19%, transparent),
      inset 0 1px 0 rgba(255, 255, 255, 0.2);
    border-color: color-mix(in srgb, var(--rose) 31%, transparent);
    color: var(--rose);
  }

  /* Active/pressed glow */
  ${GlassButton}:active & {
    background: color-mix(in srgb, var(--ink) 15%, transparent);
    box-shadow:
      0 2px 12px rgba(0, 0, 0, 0.1),
      0 0 28px color-mix(in srgb, var(--rose) 25%, transparent),
      inset 0 1px 0 rgba(255, 255, 255, 0.25);
  }
`;

const Count = styled.span`
  font-family: var(--font-sans);
  font-variant-numeric: tabular-nums;
  font-size: 14px;
  font-weight: 600;
  min-width: 16px;
  color: var(--ink-faint);
  transition: color 0.2s var(--ease-silk);

  ${GlassButton}:hover & {
    color: var(--rose);
  }
`;

export default HighlightCount;
