import { X } from "lucide-react";
import styled, { keyframes } from "styled-components";
import { Sparkle } from "@/components/decor/Sparkle";
import { Button } from "@/components/ui/Button";
import { Skeleton } from "../generics/skeleton";

// Max labels to show (roughly 4 lines on lower resolutions)
const MAX_VISIBLE_LABELS = 15;

// Pre-generated widths for skeleton labels to avoid CLS
// These simulate realistic label widths (40-100px range)
const SKELETON_LABEL_WIDTHS = [52, 78, 64, 45, 88, 56, 72, 94, 48, 82, 60, 75, 68, 42, 86];
const SKELETON_LABELS = SKELETON_LABEL_WIDTHS.map((width, i) => ({ id: `skeleton-${i}`, width }));

interface LabelFilterProps {
  labels: string[];
  selectedLabels: string[];
  onToggle: (label: string) => void;
  onClear?: () => void;
  isLoading?: boolean;
}

/**
 * Topic filter as a row of toggle chips (spec §7.7 chip recipe). It is a
 * multi-select, so each chip is a toggle button with `aria-pressed`.
 */
export function LabelFilter({
  labels,
  selectedLabels,
  onToggle,
  onClear,
  isLoading,
}: LabelFilterProps) {
  const hasSelection = selectedLabels.length > 0;
  // One sparkle for the whole row (spec §7.9 budget): it marks the chip picked
  // last; the other selected chips keep the rose wash and border
  const latestLabel = selectedLabels[selectedLabels.length - 1];

  // Show skeleton while loading
  if (isLoading) {
    return (
      <Container>
        <FilterRow>
          <LabelsScroll>
            {SKELETON_LABELS.map(({ id, width }) => (
              <SkeletonLabel key={id} $width={width} />
            ))}
          </LabelsScroll>
        </FilterRow>
      </Container>
    );
  }

  if (labels.length === 0) return null;

  // Limit to first 15 labels
  const visibleLabels = labels.slice(0, MAX_VISIBLE_LABELS);

  return (
    <Container>
      <FilterRow>
        {/* biome-ignore lint/a11y/useSemanticElements: a <fieldset> brings UA border/padding/min-inline-size that break the swipeable chip row */}
        <LabelsScroll role="group" aria-label="Filter articles by topic">
          {visibleLabels.map((label) => {
            const selected = selectedLabels.includes(label);
            return (
              <Chip
                key={label}
                $selected={selected}
                aria-pressed={selected}
                onClick={() => onToggle(label)}
                type="button"
              >
                {label === latestLabel && (
                  <ChipSparkle aria-hidden>
                    <Sparkle size={9} tone="rose" />
                  </ChipSparkle>
                )}
                {label.replace(/-/g, " ")}
              </Chip>
            );
          })}
        </LabelsScroll>
        {hasSelection && onClear && (
          <ClearSlot>
            <Button
              variant="quiet"
              size="sm"
              trailing={null}
              icon={<X aria-hidden />}
              onClick={onClear}
            >
              clear
            </Button>
          </ClearSlot>
        )}
      </FilterRow>
    </Container>
  );
}

const Container = styled.div`
  width: 100%;
`;

const FilterRow = styled.div`
  display: flex;
  align-items: flex-start;
  gap: 8px 16px;

  @media (max-width: 640px) {
    flex-direction: column;
    gap: 4px;
  }
`;

const ClearSlot = styled.div`
  display: flex;
  align-items: center;
  flex-shrink: 0;
  min-height: 34px;
`;

const LabelsScroll = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  min-width: 0;

  /* Phones: one swipeable row that bleeds to the screen edges */
  @media (max-width: 640px) {
    flex-wrap: nowrap;
    overflow-x: auto;
    width: calc(100% + 2 * var(--gutter));
    margin-inline: calc(-1 * var(--gutter));
    padding: 2px var(--gutter);
    scrollbar-width: none;
    -ms-overflow-style: none;
    mask-image: linear-gradient(
      to right,
      transparent 0,
      black var(--gutter),
      black calc(100% - var(--gutter)),
      transparent 100%
    );
    -webkit-mask-image: linear-gradient(
      to right,
      transparent 0,
      black var(--gutter),
      black calc(100% - var(--gutter)),
      transparent 100%
    );

    &::-webkit-scrollbar {
      display: none;
    }
  }
`;

const sparklePop = keyframes`
  from { transform: scale(0) rotate(-30deg); }
  to { transform: scale(1) rotate(0deg); }
`;

const ChipSparkle = styled.span`
  display: inline-flex;
  margin-right: 6px;
  animation: ${sparklePop} var(--dur-petal) var(--ease-petal) both;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

const Chip = styled.button<{ $selected: boolean }>`
  display: inline-flex;
  align-items: center;
  flex-shrink: 0;
  height: 34px;
  padding: 0 14px;
  border-radius: var(--r-pill);
  border: 1px solid ${(p) => (p.$selected ? "var(--rose)" : "var(--hairline-strong)")};
  background: ${(p) =>
    p.$selected ? "color-mix(in srgb, var(--rose-fill) 14%, transparent)" : "transparent"};
  color: ${(p) => (p.$selected ? "var(--ink)" : "var(--ink-muted)")};
  font-family: var(--font-sans);
  font-size: 14px;
  font-weight: 500;
  letter-spacing: -0.005em;
  line-height: 1;
  text-transform: lowercase;
  white-space: nowrap;
  cursor: pointer;
  -webkit-tap-highlight-color: transparent;
  transition:
    transform var(--dur-hover) var(--ease-silk),
    color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      color: var(--ink);
      border-color: ${(p) =>
        p.$selected ? "var(--rose)" : "color-mix(in srgb, var(--rose) 60%, transparent)"};
    }
  }

  &:active {
    transform: scale(0.97);
    transition-duration: var(--dur-press);
  }

  @media (prefers-reduced-motion: reduce) {
    &:active {
      transform: none;
    }
  }
`;

const SkeletonLabel = styled(Skeleton)<{ $width: number }>`
  width: ${(p) => p.$width + 28}px;
  height: 34px;
  border-radius: var(--r-pill);
  flex-shrink: 0;
`;

export default LabelFilter;
