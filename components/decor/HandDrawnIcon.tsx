"use client";

import type { LucideIcon } from "lucide-react";
import { useEffect, useId, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";

export type HandDrawnIconProps = {
  icon: LucideIcon;
  /** px (default 40) */
  size?: number;
  className?: string;
};

const FILTER_ID = "nev-hand-wobble";

/*
 * The wobble filter is static (never animated) and rendered ONCE per page:
 * the first mounted icon owns a portal with the <filter> defs, and ownership
 * passes on if that icon unmounts. Icons only reference the filter once it
 * exists, so server HTML and no-JS visitors get clean, unfiltered strokes
 * instead of a dangling url(#…) reference.
 */
const owners: string[] = [];
const listeners = new Set<() => void>();

function emit() {
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

const getOwner = () => owners[0] ?? null;
const getServerOwner = () => null;

/**
 * A lucide icon at strokeWidth 1.5 in --rose-fill, run through a hand-drawn
 * wobble (feTurbulence 0.035 / 2 octaves / seed 7 → feDisplacementMap 1.8),
 * for the /info "what i like" scrapbook rows (spec §9.4).
 */
export function HandDrawnIcon({ icon: Icon, size = 40, className }: HandDrawnIconProps) {
  const id = useId();
  const owner = useSyncExternalStore(subscribe, getOwner, getServerOwner);

  useEffect(() => {
    owners.push(id);
    emit();
    return () => {
      const index = owners.indexOf(id);
      if (index !== -1) owners.splice(index, 1);
      emit();
    };
  }, [id]);

  return (
    <Box className={className} data-hand-icon="" $size={size}>
      <Icon
        aria-hidden="true"
        focusable="false"
        size={size}
        strokeWidth={1.5}
        style={owner ? { filter: `url(#${FILTER_ID})` } : undefined}
      />
      {owner === id && createPortal(<WobbleDefs />, document.body)}
    </Box>
  );
}

function WobbleDefs() {
  return (
    <svg aria-hidden="true" focusable="false" width="0" height="0" style={HIDDEN_SVG}>
      <defs>
        <filter id={FILTER_ID} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence baseFrequency="0.035" numOctaves={2} seed={7} result="wobble-noise" />
          <feDisplacementMap
            in="SourceGraphic"
            in2="wobble-noise"
            scale="1.8"
            xChannelSelector="R"
            yChannelSelector="G"
          />
        </filter>
      </defs>
    </svg>
  );
}

const HIDDEN_SVG = { position: "absolute", width: 0, height: 0, overflow: "hidden" } as const;

const Box = styled.span<{ $size: number }>`
  display: inline-flex;
  flex: none;
  align-items: center;
  justify-content: center;
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size}px;
  color: var(--rose-fill);

  svg {
    display: block;
    overflow: visible;
  }
`;
