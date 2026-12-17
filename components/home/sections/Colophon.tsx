"use client";

import styled from "styled-components";
import { Colophon } from "@/components/editorial/Colophon";

/**
 * The homepage's sign-off: 160px of air after the last section (spec §8),
 * then the shared colophon (divider, lockup, credit, socials).
 */
export function HomeColophon() {
  return (
    <ColophonSection>
      <Colophon />
    </ColophonSection>
  );
}

const ColophonSection = styled.div`
  padding-top: 160px;

  @media (max-width: 600px) {
    padding-top: 120px;
  }
`;
