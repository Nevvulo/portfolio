import { AnimatePresence, m } from "framer-motion";
import {
  Check,
  Copy,
  Share2,
  X,
} from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";

interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: number;
  postSlug: string;
  postTitle: string;
}

export function ShareModal({ isOpen, onClose, postId, postSlug, postTitle }: ShareModalProps) {
  const [mounted, setMounted] = useState(false);
  const [copied, setCopied] = useState(false);

  const postUrl = `https://nev.so/learn/${postSlug}`;
  const canNativeShare = typeof navigator !== "undefined" && typeof navigator.share === "function";

  useEffect(() => {
    setMounted(true);
  }, []);

  // Reset state when modal opens
  useEffect(() => {
    if (isOpen) {
      setCopied(false);
    }
  }, [isOpen]);

  // Handle escape key
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  // Prevent body scroll when modal is open
  useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(postUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy:", err);
    }
  }, [postUrl]);

  const handleNativeShare = useCallback(async () => {
    if (!canNativeShare) {
      // Fallback to copy
      handleCopyLink();
      return;
    }

    try {
      await navigator.share({
        title: postTitle,
        text: `Check out "${postTitle}" on Nevulo`,
        url: postUrl,
      });
    } catch (err: any) {
      // User cancelled or share failed
      if (err.name !== "AbortError") {
        console.error("Share failed:", err);
      }
    }
  }, [canNativeShare, postTitle, postUrl, handleCopyLink]);

  if (!mounted) return null;

  return createPortal(
    <AnimatePresence>
      {isOpen && (
        <>
          <Overlay
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
          />
          <ModalWrapper onClick={onClose}>
            <ModalContainer
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.15 }}
              onClick={(e) => e.stopPropagation()}
            >
              <ModalHeader>
                <HeaderLeft>
                  <HeaderTitle>
                    <Share2 size={18} />
                    <span>share</span>
                  </HeaderTitle>
                </HeaderLeft>
                <CloseButton onClick={onClose}>
                  <X size={18} />
                </CloseButton>
              </ModalHeader>

              <ModalContent>
                <ArticlePreview>
                  <ArticleTitle>{postTitle}</ArticleTitle>
                  <ArticleUrl>{postUrl}</ArticleUrl>
                </ArticlePreview>

                <OptionsList>
                  <OptionButton onClick={handleCopyLink}>
                    <OptionIcon>
                      {copied ? <Check size={18} /> : <Copy size={18} />}
                    </OptionIcon>
                    <OptionText>
                      <OptionLabel>{copied ? "copied" : "copy link"}</OptionLabel>
                      <OptionDescription>Copy the article URL to clipboard</OptionDescription>
                    </OptionText>
                  </OptionButton>

                  <OptionButton onClick={handleNativeShare}>
                    <OptionIcon>
                      <Share2 size={18} />
                    </OptionIcon>
                    <OptionText>
                      <OptionLabel>share</OptionLabel>
                      <OptionDescription>
                        {canNativeShare
                          ? "Share via system dialog"
                          : "Copy link to clipboard"}
                      </OptionDescription>
                    </OptionText>
                  </OptionButton>
                </OptionsList>
              </ModalContent>
            </ModalContainer>
          </ModalWrapper>
        </>
      )}
    </AnimatePresence>,
    document.body,
  );
}

// Styled Components
const Overlay = styled(m.div)`
  position: fixed;
  inset: 0;
  background: color-mix(in srgb, var(--bg-deep) 72%, transparent);
  z-index: 1100;
`;

const ModalWrapper = styled.div`
  position: fixed;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1101;
  padding: 20px;
`;

const ModalContainer = styled(m.div)`
  background: color-mix(in srgb, var(--bg-raised) 98%, transparent);
  border: 1px solid var(--hairline);
  border-radius: var(--r-lg);
  box-shadow: var(--surface-shadow);
  font-family: var(--font-sans);
  width: 100%;
  max-width: 420px;
  max-height: 80vh;
  overflow: hidden;
  display: flex;
  flex-direction: column;
`;

const ModalHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px 20px;
  border-bottom: 1px solid var(--hairline);
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const HeaderTitle = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  color: var(--ink);
  font-weight: 600;
  font-size: 15px;

  svg {
    color: var(--rose);
  }
`;

const CloseButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  background: transparent;
  border-radius: var(--r-xs);
  color: var(--ink-faint);
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);

  &:hover {
    background: color-mix(in srgb, var(--ink) 10%, transparent);
    color: var(--ink);
  }
`;

const ModalContent = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 20px;
`;

const ArticlePreview = styled.div`
  padding: 14px;
  background: color-mix(in srgb, var(--ink) 3%, transparent);
  border: 1px solid var(--hairline);
  border-radius: var(--r-sm);
  margin-bottom: 20px;
`;

const ArticleTitle = styled.div`
  font-size: 14px;
  font-weight: 600;
  color: var(--ink);
  margin-bottom: 4px;
  line-height: 1.4;
`;

const ArticleUrl = styled.div`
  font-size: 12px;
  color: var(--ink-muted);
  word-break: break-all;
`;

const OptionsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const OptionButton = styled.button<{ disabled?: boolean }>`
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px 14px;
  background: color-mix(in srgb, var(--ink) 5%, transparent);
  border: 1px solid var(--hairline);
  border-radius: var(--r-sm);
  cursor: ${(p) => (p.disabled ? "not-allowed" : "pointer")};
  transition:
    color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);
  text-align: left;
  opacity: ${(p) => (p.disabled ? 0.6 : 1)};

  &:hover:not(:disabled) {
    background: color-mix(in srgb, var(--rose-fill) 10%, transparent);
    border-color: color-mix(in srgb, var(--rose) 45%, transparent);
  }

  > svg:last-child {
    margin-left: auto;
    color: var(--ink-faint);
    flex-shrink: 0;
  }
`;

const OptionIcon = styled.div<{ $disabled?: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: ${(p) =>
    p.$disabled
      ? "color-mix(in srgb, var(--ink) 5%, transparent)"
      : "color-mix(in srgb, var(--rose-fill) 15%, transparent)"};
  border-radius: var(--r-xs);
  color: ${(p) => (p.$disabled ? "var(--ink-faint)" : "var(--rose)")};
  flex-shrink: 0;

  .spin {
    animation: spin 1s linear infinite;
  }

  @keyframes spin {
    from { transform: rotate(0deg); }
    to { transform: rotate(360deg); }
  }
`;

const OptionText = styled.div`
  flex: 1;
  min-width: 0;
`;

const OptionLabel = styled.div<{ $disabled?: boolean }>`
  font-size: 14px;
  font-weight: 500;
  color: ${(p) => (p.$disabled ? "var(--ink-faint)" : "var(--ink)")};
  margin-bottom: 2px;
`;

const OptionDescription = styled.div`
  font-size: 12px;
  color: var(--ink-muted);
`;

