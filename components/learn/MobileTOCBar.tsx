import { scrollBehavior } from "@/lib/motion";
import { AnimatePresence, m, useReducedMotion } from "framer-motion";
import { ChevronDown, ChevronUp, MoreVertical, X } from "lucide-react";
import { type ReactNode, type RefObject, useCallback, useEffect, useRef, useState } from "react";
import styled from "styled-components";
import { NevuloLockup } from "@/components/brand/NevuloLockup";
import { DUR, EASE_ARRAY } from "@/constants/motion";
import type { TOCItem } from "./TableOfContents";

const ENTER = { duration: DUR.hover / 1000, ease: EASE_ARRAY.silk };
const EXIT = { duration: DUR.exit / 1000, ease: EASE_ARRAY.exit };
/** Reduced motion: opacity only (spec §5.2) */
const FADE = { duration: DUR.micro / 1000, ease: "linear" as const };

/**
 * Enter/exit props for a piece of the bar: `offset` (y, scale) slides in on the
 * house curves, or the piece only fades under reduced motion
 */
function presence(reduceMotion: boolean, offset: { y?: number; scale?: number } = {}) {
  if (reduceMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1, transition: FADE },
      exit: { opacity: 0, transition: FADE },
    };
  }
  const tucked = { opacity: 0, ...offset };
  const rest = {
    opacity: 1,
    ...(offset.y !== undefined && { y: 0 }),
    ...(offset.scale !== undefined && { scale: 1 }),
  };
  return {
    initial: tucked,
    animate: { ...rest, transition: ENTER },
    exit: { ...tucked, transition: EXIT },
  };
}

interface MobileTOCBarProps {
  articleTitle: string;
  headings: TOCItem[];
  activeHeading: string;
  readProgress: number;
  progressRingRef?: RefObject<SVGCircleElement>;
  isVisible: boolean;
  onHeadingClick: (id: string) => void;
  toolbarContent: ReactNode;
}

export function MobileTOCBar({
  articleTitle,
  headings,
  activeHeading,
  readProgress,
  progressRingRef,
  isVisible,
  onHeadingClick,
  toolbarContent,
}: MobileTOCBarProps) {
  const reduceMotion = useReducedMotion() ?? false;
  const [isExpanded, setIsExpanded] = useState(false);
  const [toolbarOpen, setToolbarOpen] = useState(false);
  const tocListRef = useRef<HTMLDivElement>(null);

  // Get current section text
  const currentSection = headings.find((h) => h.id === activeHeading);
  const currentSectionText = currentSection?.text || headings[0]?.text || "Contents";

  // Handle heading click - collapse first, then scroll
  const handleHeadingClick = useCallback(
    (id: string) => {
      setIsExpanded(false);
      // Small delay to let the collapse animation start before scrolling
      setTimeout(() => {
        onHeadingClick(id);
      }, 50);
    },
    [onHeadingClick],
  );

  // Close on escape
  useEffect(() => {
    if (!isExpanded && !toolbarOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsExpanded(false);
        setToolbarOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isExpanded, toolbarOpen]);

  // Scroll active item into view when expanded
  useEffect(() => {
    if (isExpanded && tocListRef.current && activeHeading) {
      const activeItem = tocListRef.current.querySelector(`[data-heading-id="${activeHeading}"]`);
      if (activeItem) {
        activeItem.scrollIntoView({ block: "nearest", behavior: scrollBehavior() });
      }
    }
  }, [isExpanded, activeHeading]);

  return (
    <AnimatePresence>
      {isVisible && (
        <BarContainer {...presence(reduceMotion, { y: -20 })}>
          {/* Header row with logo */}
          <HeaderRow>
            <NevuloLockup size={14} href="/" />
          </HeaderRow>

          {/* Section row */}
          <SectionRow>
            <SectionLeft
              onClick={() => {
                const newState = !isExpanded;
                setIsExpanded(newState);
                // Close toolbar when opening TOC
                if (newState) setToolbarOpen(false);
              }}
            >
              <ProgressRing progress={readProgress} ringRef={progressRingRef} />
              <SectionTextContainer>
                <AnimatePresence mode="wait" initial={false}>
                  {isExpanded ? (
                    <SectionText key="title" {...presence(reduceMotion, { y: -8 })}>
                      {articleTitle}
                    </SectionText>
                  ) : (
                    <SectionText key="section" {...presence(reduceMotion, { y: 8 })}>
                      {currentSectionText}
                    </SectionText>
                  )}
                </AnimatePresence>
              </SectionTextContainer>
              <ChevronButton aria-label={isExpanded ? "Collapse TOC" : "Expand TOC"}>
                {isExpanded ? <ChevronUp size={18} /> : <ChevronDown size={18} />}
              </ChevronButton>
            </SectionLeft>

            <ToolbarToggle
              onClick={() => {
                const newState = !toolbarOpen;
                setToolbarOpen(newState);
                // Close TOC when opening toolbar
                if (newState) setIsExpanded(false);
              }}
              $isOpen={toolbarOpen}
              aria-label={toolbarOpen ? "Close toolbar" : "Open toolbar"}
            >
              {toolbarOpen ? <X size={18} /> : <MoreVertical size={18} />}
            </ToolbarToggle>
          </SectionRow>

          {/* Expanded TOC list */}
          <AnimatePresence>
            {isExpanded && (
              <TOCListContainer ref={tocListRef} {...presence(reduceMotion, { y: -8 })}>
                <TOCList>
                  {headings.map((heading) => (
                    <TOCItemButton
                      key={heading.id}
                      data-heading-id={heading.id}
                      $level={heading.level}
                      $isActive={activeHeading === heading.id}
                      onClick={() => handleHeadingClick(heading.id)}
                    >
                      {heading.text}
                    </TOCItemButton>
                  ))}
                </TOCList>
              </TOCListContainer>
            )}
          </AnimatePresence>

          {/* Toolbar dropdown */}
          <AnimatePresence>
            {toolbarOpen && (
              <>
                <ToolbarOverlay
                  {...presence(reduceMotion)}
                  onClick={() => setToolbarOpen(false)}
                />
                <ToolbarDropdown {...presence(reduceMotion, { y: -8, scale: 0.95 })}>
                  {toolbarContent}
                </ToolbarDropdown>
              </>
            )}
          </AnimatePresence>
        </BarContainer>
      )}
    </AnimatePresence>
  );
}

// Progress ring component
function ProgressRing({
  progress,
  ringRef,
}: {
  progress: number;
  ringRef?: RefObject<SVGCircleElement>;
}) {
  const size = 22;
  const strokeWidth = 2.5;
  const radius = (size - strokeWidth) / 2;
  const circumference = radius * 2 * Math.PI;
  const offset = circumference - (progress / 100) * circumference;

  return (
    <RingSvg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        style={{ stroke: "var(--hairline-strong)" }}
      />
      <circle
        ref={ringRef}
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        strokeWidth={strokeWidth}
        strokeLinecap="round"
        strokeDasharray={circumference}
        strokeDashoffset={offset}
        style={{
          stroke: "var(--rose-fill)",
          transform: "rotate(-90deg)",
          transformOrigin: "50% 50%",
          transition: "stroke-dashoffset 0.3s var(--ease-silk)",
        }}
      />
    </RingSvg>
  );
}

// Styled components

/* While reading on smaller screens this bar stands in for the site nav (it
   carries the lockup home link), so it stacks above it */
const BarContainer = styled(m.div)`
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  z-index: 1000;
  background: color-mix(in srgb, var(--bg-raised) 94%, transparent);
  border-bottom: 1px solid var(--hairline);
  padding-top: env(safe-area-inset-top);

  /* Only show on mobile */
  @media (min-width: 1201px) {
    display: none;
  }
`;

const HeaderRow = styled.div`
  display: flex;
  align-items: center;
  padding: 8px 16px;
  border-bottom: 1px solid var(--hairline);
`;

const SectionRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 16px;
  height: 44px;
`;

const SectionLeft = styled.button`
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
  background: none;
  border: none;
  padding: 0;
  cursor: pointer;
  text-align: left;
`;

const SectionTextContainer = styled.div`
  flex: 1;
  min-width: 0;
  overflow: hidden;
`;

const SectionText = styled(m.span)`
  display: block;
  font-size: 14px;
  font-weight: 500;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
  font-family: var(--font-sans);
`;

const ChevronButton = styled.span`
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--ink-faint);
  flex-shrink: 0;
`;

const ToolbarToggle = styled.button<{ $isOpen: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: none;
  border-radius: var(--r-pill);
  background: ${(props) =>
    props.$isOpen ? "color-mix(in srgb, var(--rose-fill) 20%, transparent)" : "transparent"};
  color: ${(props) => (props.$isOpen ? "var(--rose)" : "var(--ink-muted)")};
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk);
  flex-shrink: 0;
  margin-left: 8px;

  &:hover {
    background: color-mix(in srgb, var(--rose-fill) 15%, transparent);
    color: var(--rose);
  }
`;

const RingSvg = styled.svg`
  flex-shrink: 0;
`;

const TOCListContainer = styled(m.div)`
  overflow: hidden;
`;

const TOCList = styled.div`
  max-height: 60vh;
  overflow-y: auto;
  padding: 8px 0;
  border-top: 1px solid var(--hairline);

  /* Custom scrollbar */
  scrollbar-width: thin;
  scrollbar-color: var(--scrollbar) transparent;

  &::-webkit-scrollbar {
    width: 4px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }

  &::-webkit-scrollbar-thumb {
    background: color-mix(in srgb, var(--rose-fill) 30%, transparent);
    border-radius: 2px;
  }
`;

const TOCItemButton = styled.button<{ $level: 2 | 3; $isActive: boolean }>`
  display: block;
  width: 100%;
  padding: 12px 16px;
  padding-left: ${(props) => (props.$level === 3 ? "32px" : "16px")};
  background: none;
  border: none;
  border-left: 2px solid ${(props) => (props.$isActive ? "var(--rose-fill)" : "transparent")};
  text-align: left;
  font-size: 14px;
  font-weight: ${(props) => (props.$level === 2 ? 500 : 400)};
  color: ${(props) =>
    props.$isActive
      ? "var(--rose)"
      : props.$level === 2
        ? "var(--ink-muted)"
        : "var(--ink-faint)"};
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk);
  font-family: var(--font-sans);
  line-height: 1.4;

  &:hover {
    background: color-mix(in srgb, var(--rose-fill) 10%, transparent);
    color: ${(props) => (props.$isActive ? "var(--rose)" : "var(--ink)")};
  }

  &:active {
    background: color-mix(in srgb, var(--rose-fill) 15%, transparent);
  }
`;

const ToolbarOverlay = styled(m.div)`
  position: fixed;
  inset: 0;
  z-index: 99;
`;

const ToolbarDropdown = styled(m.div)`
  position: absolute;
  top: calc(100% + 8px);
  right: 16px;
  z-index: 101;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 8px;
  background: color-mix(in srgb, var(--bg-raised) 95%, transparent);
  border: 1px solid var(--hairline);
  border-radius: var(--r-md);
  box-shadow: var(--surface-shadow);
`;
