import styled from "styled-components";

export const Labels = styled.div`
  margin-top: 0.5em;
  display: flex;
  flex-direction: row;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: flex-start;
  gap: 6px;
`;

/**
 * Topic tag: a quiet neutral pill (Figtree 600 11px lowercase, spec §7.5), so
 * the coloured difficulty pills beside it keep their meaning. Tokens only:
 * on a photo overlay, put the overlay in a `data-theme="dark"` subtree.
 */
export const Label = styled.div`
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 10px;
  border-radius: var(--r-pill);
  background: color-mix(in srgb, var(--ink) 8%, transparent);
  color: var(--ink-muted);
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  letter-spacing: 0.005em;
  text-transform: lowercase;
  white-space: nowrap;
`;
