import type { ReactNode } from "react";
import styled from "styled-components";
import { FadeUpGroup } from "@/components/motion/FadeUp";

interface VaultGridProps {
  children: ReactNode;
  /** ms before the first card reveals, e.g. to follow a page entrance */
  revealDelay?: number;
}

/** Vault cards, revealed on a diagonal as the grid scrolls in */
export function VaultGrid({ children, revealDelay = 0 }: VaultGridProps) {
  return (
    <Grid pattern="diagonal" columns="auto" variant="lift" baseDelay={revealDelay}>
      {children}
    </Grid>
  );
}

const Grid = styled(FadeUpGroup)`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  width: 100%;

  @media (max-width: 1100px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }

  @media (max-width: 640px) {
    grid-template-columns: minmax(0, 1fr);
    gap: 14px;
  }
`;
