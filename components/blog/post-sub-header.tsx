import styled from "styled-components";

export const PostSubheader = styled.div`
  color: var(--ink);
  display: flex;
  justify-items: center;

  > div {
    margin-left: 8px;
  }

  p {
    display: flex;
    flex-direction: row;
    align-items: center;
    gap: 6px;
    flex-wrap: wrap;
    color: var(--ink-muted);
    font-family: var(--font-serif-display);
    font-style: italic;
    font-variation-settings: var(--fr-text);
    font-size: 16px;
    margin: 0.5em 0.5em 0.25em 0;
    line-height: 1.5;
  }

  strong {
    color: var(--ink);
    font-family: var(--font-sans);
    letter-spacing: -0.2px;
  }
`;
