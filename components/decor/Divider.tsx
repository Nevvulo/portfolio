"use client";

import styled from "styled-components";
import { DrawOnLine } from "@/components/motion/DrawOn";
import { useReveal } from "@/components/motion/reveal";
import { Sparkle } from "./Sparkle";

/**
 * Chapter divider (spec §7.4): a 1px hairline with a 9px rose sparkle on its
 * centre. The rule grows from the centre over 900ms silk; the sparkle pops at
 * 600ms. Used between /info chapters and above the colophon.
 */
export function Divider({ className }: { className?: string }) {
  const ref = useReveal<HTMLDivElement>();
  return (
    // biome-ignore lint/a11y/useSemanticElements: the separator wraps the animated rule and sparkle, and <hr> is a void element that can't hold children
    <Root ref={ref} role="separator" className={className} data-reveal-scope="">
      <Rule origin="center" duration={900} />
      <Mark>
        <Sparkle size={9} tone="rose" pop={{ delay: 600 }} />
      </Mark>
    </Root>
  );
}

const Root = styled.div`
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  height: 24px;
`;

const Rule = styled(DrawOnLine)`
  position: absolute;
  left: 0;
  right: 0;
  top: 50%;
  height: 1px;
  background: var(--hairline);
  /* a small breath of air either side of the sparkle */
  -webkit-mask: linear-gradient(
    to right,
    black calc(50% - 16px),
    transparent calc(50% - 16px) calc(50% + 16px),
    black calc(50% + 16px)
  );
  mask: linear-gradient(
    to right,
    black calc(50% - 16px),
    transparent calc(50% - 16px) calc(50% + 16px),
    black calc(50% + 16px)
  );
`;

const Mark = styled.span`
  position: relative;
  display: inline-flex;
  padding: 0 10px;
`;
