import styled from "styled-components";

interface DocumentPreviewProps {
  url: string;
}

export function DocumentPreview({ url }: DocumentPreviewProps) {
  // Use Google Docs Viewer for .docx, .xlsx, .pptx preview
  const viewerUrl = `https://docs.google.com/gview?url=${encodeURIComponent(url)}&embedded=true`;

  return (
    <Container>
      <DocEmbed src={viewerUrl} title="Document Preview" />
      <Fallback>
        <p>Unable to display document preview.</p>
        <a href={url} target="_blank" rel="noopener noreferrer">
          Download file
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

const DocEmbed = styled.iframe`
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
