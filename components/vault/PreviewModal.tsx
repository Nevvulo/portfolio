import { Download, X } from "lucide-react";
import { useEffect } from "react";
import styled from "styled-components";
import { Button } from "@/components/ui/Button";
import { DocumentPreview } from "./DocumentPreview";
import { PdfPreview } from "./PdfPreview";
import type { VaultItem } from "./VaultCard";
import { VideoPlayer } from "./VideoPlayer";

interface PreviewModalProps {
  item: VaultItem;
  onClose: () => void;
}

// Check if file is a document that can be previewed via Google Docs Viewer
function isPreviewableDocument(mimeType?: string): boolean {
  if (!mimeType) return false;
  const previewable = [
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ];
  return previewable.includes(mimeType);
}

export function PreviewModal({ item, onClose }: PreviewModalProps) {
  // Close on escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = "";
    };
  }, []);

  const isPdf = item.fileType === "pdf";
  const isVideo = item.type === "video" || item.fileType === "video";
  const isImage = item.fileType === "image";
  const isDocument = item.fileType === "document" && isPreviewableDocument(item.mimeType);

  return (
    <Overlay onClick={onClose}>
      <Modal onClick={(e) => e.stopPropagation()}>
        <ModalHeader>
          <ModalTitle>{item.title}</ModalTitle>
          <HeaderActions>
            {item.fileUrl && (
              <Button
                variant="ghost"
                size="sm"
                href={item.fileUrl}
                download
                target="_blank"
                icon={<Download />}
              >
                Download
              </Button>
            )}
            <CloseButton onClick={onClose} aria-label="Close preview">
              <X size={24} />
            </CloseButton>
          </HeaderActions>
        </ModalHeader>

        <ModalContent>
          {isPdf && item.fileUrl && <PdfPreview url={item.fileUrl} />}
          {isVideo && item.fileUrl && <VideoPlayer url={item.fileUrl} />}
          {isImage && item.fileUrl && <ImagePreview src={item.fileUrl} alt={item.title} />}
          {isDocument && item.fileUrl && <DocumentPreview url={item.fileUrl} />}
          {!isPdf && !isVideo && !isImage && !isDocument && (
            <NoPreview>
              <p>Preview not available for this file type.</p>
              {item.fileUrl && (
                <Button href={item.fileUrl} download target="_blank" trailing="download">
                  Download File
                </Button>
              )}
            </NoPreview>
          )}
        </ModalContent>
      </Modal>
    </Overlay>
  );
}

const Overlay = styled.div`
  position: fixed;
  inset: 0;
  background: rgba(14, 7, 15, 0.82);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  padding: 24px;
`;

const Modal = styled.div`
  background: var(--bg-raised);
  border: 1px solid var(--hairline);
  border-radius: var(--r-lg);
  box-shadow: var(--surface-shadow);
  width: 100%;
  max-width: 1000px;
  max-height: 90vh;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px 14px 22px;
  border-bottom: 1px solid var(--hairline);
  flex-shrink: 0;
`;

const ModalTitle = styled.h2`
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: 22px;
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.2;
  color: var(--ink);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;

const HeaderActions = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const CloseButton = styled.button`
  display: inline-flex;
  padding: 8px;
  background: transparent;
  border: none;
  border-radius: var(--r-pill);
  color: var(--ink-muted);
  cursor: pointer;
  transition: color var(--dur-micro) var(--ease-silk);

  &:hover {
    color: var(--ink);
  }
`;

const ModalContent = styled.div`
  flex: 1;
  overflow: auto;
  min-height: 0;
`;

const ImagePreview = styled.img`
  width: 100%;
  height: auto;
  display: block;
`;

const NoPreview = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 64px;
  font-family: var(--font-sans);
  color: var(--ink-muted);
  text-align: center;

  p {
    margin: 0 0 24px;
  }
`;
