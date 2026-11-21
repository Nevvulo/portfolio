import styled from "styled-components";

interface PdfPreviewProps {
  url: string;
}

export function PdfPreview({ url }: PdfPreviewProps) {
  // Use Google Docs viewer for better compatibility
  // Or embed directly if the browser supports it
  const embedUrl = url;

  return (
    <Container>
      <PdfEmbed src={embedUrl} title="PDF Preview" />
      <Fallback>
        <p>Unable to display PDF preview.</p>
        <a href={url} target="_blank" rel="noopener noreferrer">
          Open in new tab
        </a>
      </Fallback>
    </Container>
  );
}

const Container = styled.div`
  width: 100%;
  height: 70vh;
  min-height: 400px;
  position: relative;
  background: var(--bg-deep);
`;

const PdfEmbed = styled.iframe`
  width: 100%;
  height: 100%;
  border: none;

  &:not([src]) + div {
    display: flex;
  }
`;

const Fallback = styled.div`
  display: none;
  position: absolute;
  inset: 0;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  font-family: var(--font-sans);
  color: var(--ink-muted);
  text-align: center;
  gap: 16px;

  p {
    margin: 0;
  }

  a {
    color: var(--rose);
    font-weight: 500;
    text-decoration: underline wavy 1.5px;
    text-underline-offset: 4px;
    text-decoration-color: color-mix(in srgb, var(--rose-fill) 50%, transparent);
    transition: text-decoration-color var(--dur-micro) var(--ease-silk);

    &:hover {
      text-decoration-color: var(--rose-fill);
    }
  }
`;
