"use client";

import styled from "styled-components";

/**
 * Homepage section shells (spec §8, global): 8px grid, `--section-gap` above
 * each section, content in the wide column. The hero and the home nav use
 * `--col-hero`, which now aliases `--col-wide` so the whole page shares one
 * left edge (set it back to 900px in tokens.css for the inset hero).
 * No section paints a background — the global lava veil shows through.
 */
export const HomeSection = styled.section`
  position: relative;
  padding-top: var(--section-gap);
`;

/** The page's wide column, aligned with the nav, headers and colophon */
export const WideColumn = styled.div`
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin-inline: auto;
`;
