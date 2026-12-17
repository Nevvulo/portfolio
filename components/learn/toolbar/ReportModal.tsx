import { AnimatePresence, m } from "framer-motion";
import {
  AlertCircle,
  ArrowLeft,
  Check,
  ChevronRight,
  ExternalLink,
  FileText,
  Flag,
  HelpCircle,
  Mail,
  Scale,
  ThumbsDown,
  UserX,
  X,
} from "lucide-react";
import Link from "next/link";
import React, { useCallback, useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { submitContentReport } from "@/src/db/actions/blog";

type ReportCategory =
  | "content_quality"
  | "factual_error"
  | "dislike"
  | "infringement"
  | "contact_request"
  | "mention_removal"
  | "other";

interface ReportOption {
  id: ReportCategory;
  icon: React.ReactNode;
  label: string;
  description: string;
  requiresText: boolean;
  redirectTo?: string; // If set, redirects instead of showing text input
}

const REPORT_OPTIONS: ReportOption[] = [
  {
    id: "content_quality",
    icon: <FileText size={18} />,
    label: "Content/quality issue",
    description: "Typo, spelling mistake, or formatting problem",
    requiresText: true,
  },
  {
    id: "factual_error",
    icon: <AlertCircle size={18} />,
    label: "Major factual error",
    description: "Misreporting or misunderstanding of facts",
    requiresText: true,
  },
  {
    id: "dislike",
    icon: <ThumbsDown size={18} />,
    label: "I don't like this content",
    description: "Personal preference or disagreement",
    requiresText: true,
  },
  {
    id: "infringement",
    icon: <Scale size={18} />,
    label: "There's an infringement issue",
    description: "Copyright, trademark, or legal concern",
    requiresText: true,
  },
  {
    id: "contact_request",
    icon: <Mail size={18} />,
    label: "I need to get in touch directly",
    description: "Want to discuss this content privately",
    requiresText: false,
    redirectTo: "/info",
  },
  {
    id: "mention_removal",
    icon: <UserX size={18} />,
    label: "I'm mentioned and want to be removed",
    description: "Request to remove personal mention",
    requiresText: true,
  },
  {
    id: "other",
    icon: <HelpCircle size={18} />,
    label: "It's something else",
    description: "Other issue not listed above",
    requiresText: true,
  },
];

interface ReportModalProps {
  isOpen: boolean;
  onClose: () => void;
  postId: number;
  postTitle?: string;
}

type ScreenState = "categories" | "text-input" | "success" | "already-reported";

export function ReportModal({ isOpen, onClose, postId }: ReportModalProps) {
  const [mounted, setMounted] = useState(false);
  const [screen, setScreen] = useState<ScreenState>("categories");
  const [selectedCategory, setSelectedCategory] = useState<ReportOption | null>(null);
  const [reason, setReason] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  React.useEffect(() => {
    setMounted(true);
  }, []);

  // Reset state when modal opens
  React.useEffect(() => {
    if (isOpen) {
      setScreen("categories");
      setSelectedCategory(null);
      setReason("");
    }
  }, [isOpen]);

  // Handle escape key
  React.useEffect(() => {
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
  React.useEffect(() => {
    if (isOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [isOpen]);

  const handleSubmit = useCallback(
    async (category?: ReportCategory, submittedReason?: string) => {
      const cat = category || selectedCategory?.id;
      const text = submittedReason ?? reason;

      if (!cat) return;

      setIsSubmitting(true);
      try {
        await submitContentReport(postId, cat, text || undefined);
        setScreen("success");
      } catch (error: unknown) {
        if (error instanceof Error && error.message.includes("already reported")) {
          setScreen("already-reported");
        } else {
          console.error("Failed to submit report:", error);
          alert("Failed to submit report. Please try again.");
        }
      } finally {
        setIsSubmitting(false);
      }
    },
    [postId, selectedCategory, reason],
  );

  const handleCategorySelect = useCallback(
    (option: ReportOption) => {
      setSelectedCategory(option);

      if (option.redirectTo) {
        // Don't change screen, just show redirect info
        return;
      }

      if (option.requiresText) {
        setScreen("text-input");
      } else {
        // Submit immediately if no text required
        handleSubmit(option.id, "");
      }
    },
    [handleSubmit],
  );

  const handleBack = useCallback(() => {
    setScreen("categories");
    setSelectedCategory(null);
    setReason("");
  }, []);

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
                  {screen === "text-input" && (
                    <BackButton onClick={handleBack}>
                      <ArrowLeft size={16} />
                    </BackButton>
                  )}
                  <HeaderTitle>
                    <Flag size={18} />
                    <span>report content</span>
                  </HeaderTitle>
                </HeaderLeft>
                <CloseButton onClick={onClose}>
                  <X size={18} />
                </CloseButton>
              </ModalHeader>

              <ModalContent>
                <AnimatePresence mode="wait">
                  {screen === "categories" && (
                    <ScreenContainer
                      key="categories"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <ScreenTitle>Is there something wrong?</ScreenTitle>
                      <ScreenSubtitle>
                        Pick from any of the options below to let staff know about your issue.
                      </ScreenSubtitle>

                      <OptionsList>
                        {REPORT_OPTIONS.map((option) => (
                          <OptionButton
                            key={option.id}
                            onClick={() => handleCategorySelect(option)}
                            $isRedirect={!!option.redirectTo}
                          >
                            <OptionIcon>{option.icon}</OptionIcon>
                            <OptionText>
                              <OptionLabel>{option.label}</OptionLabel>
                              <OptionDescription>{option.description}</OptionDescription>
                            </OptionText>
                            {option.redirectTo ? (
                              <ExternalLink size={16} />
                            ) : (
                              <ChevronRight size={16} />
                            )}
                          </OptionButton>
                        ))}
                      </OptionsList>

                      {selectedCategory?.redirectTo && (
                        <RedirectNotice>
                          <p>
                            To get in touch directly about this content, please use our contact page
                            and reference the article title in your message.
                          </p>
                          <ContactLink href={selectedCategory.redirectTo}>
                            Go to Contact Page
                            <ExternalLink size={14} />
                          </ContactLink>
                        </RedirectNotice>
                      )}
                    </ScreenContainer>
                  )}

                  {screen === "text-input" && selectedCategory && (
                    <ScreenContainer
                      key="text-input"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <ScreenTitle>{selectedCategory.label}</ScreenTitle>
                      <ScreenSubtitle>
                        Please provide details to help us understand and address your concern.
                      </ScreenSubtitle>

                      <TextArea
                        value={reason}
                        onChange={(e) => setReason(e.target.value)}
                        placeholder="Describe the issue in detail..."
                        rows={5}
                        autoFocus
                      />

                      <SubmitButton
                        onClick={() => handleSubmit()}
                        disabled={isSubmitting || !reason.trim()}
                      >
                        {isSubmitting ? "Submitting..." : "Submit Report"}
                      </SubmitButton>
                    </ScreenContainer>
                  )}

                  {screen === "success" && (
                    <ScreenContainer
                      key="success"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <SuccessIcon>
                        <Check size={32} />
                      </SuccessIcon>
                      <ScreenTitle>Report Submitted</ScreenTitle>
                      <ScreenSubtitle>
                        Thank you for your feedback. We'll review your report and take appropriate
                        action if needed.
                      </ScreenSubtitle>
                      <DoneButton onClick={onClose}>Done</DoneButton>
                    </ScreenContainer>
                  )}

                  {screen === "already-reported" && (
                    <ScreenContainer
                      key="already-reported"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      exit={{ opacity: 0 }}
                      transition={{ duration: 0.15 }}
                    >
                      <WarningIcon>
                        <AlertCircle size={32} />
                      </WarningIcon>
                      <ScreenTitle>Already Reported</ScreenTitle>
                      <ScreenSubtitle>
                        You've already submitted a report for this content. We're reviewing it and
                        will take action if needed.
                      </ScreenSubtitle>
                      <DoneButton onClick={onClose}>Got it</DoneButton>
                    </ScreenContainer>
                  )}
                </AnimatePresence>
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
  max-width: 480px;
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

const BackButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  border: none;
  background: color-mix(in srgb, var(--ink) 10%, transparent);
  border-radius: var(--r-xs);
  color: var(--ink-muted);
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);

  &:hover {
    background: color-mix(in srgb, var(--ink) 15%, transparent);
    color: var(--ink);
  }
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

const ScreenContainer = styled(m.div)`
  display: flex;
  flex-direction: column;
`;

const ScreenTitle = styled.h3`
  margin: 0 0 8px;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: 22px;
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.15;
  text-transform: lowercase;
  color: var(--ink);
`;

const ScreenSubtitle = styled.p`
  margin: 0 0 20px;
  font-size: 14px;
  color: var(--ink-faint);
  line-height: 1.5;
`;

const OptionsList = styled.div`
  display: flex;
  flex-direction: column;
  gap: 8px;
`;

const OptionButton = styled.button<{ $isRedirect?: boolean }>`
  display: flex;
  align-items: center;
  gap: 12px;
  width: 100%;
  padding: 12px 14px;
  background: color-mix(in srgb, var(--ink) 5%, transparent);
  border: 1px solid var(--hairline);
  border-radius: var(--r-sm);
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);
  text-align: left;

  &:hover {
    background: color-mix(in srgb, var(--rose-fill) 10%, transparent);
    border-color: color-mix(in srgb, var(--rose) 45%, transparent);
  }

  > svg:last-child {
    margin-left: auto;
    color: var(--ink-faint);
    flex-shrink: 0;
  }
`;

const OptionIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: color-mix(in srgb, var(--rose-fill) 15%, transparent);
  border-radius: var(--r-sm);
  color: var(--rose);
  flex-shrink: 0;
`;

const OptionText = styled.div`
  flex: 1;
  min-width: 0;
`;

const OptionLabel = styled.div`
  font-size: 14px;
  font-weight: 500;
  color: var(--ink);
  margin-bottom: 2px;
`;

const OptionDescription = styled.div`
  font-size: 12px;
  color: var(--ink-muted);
`;

const RedirectNotice = styled.div`
  margin-top: 16px;
  padding: 14px;
  background: color-mix(in srgb, var(--rose-fill) 10%, transparent);
  border: 1px solid color-mix(in srgb, var(--rose) 35%, transparent);
  border-radius: var(--r-sm);

  p {
    margin: 0 0 12px;
    font-size: 13px;
    color: var(--ink-muted);
    line-height: 1.5;
  }
`;

const ContactLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 6px;
  color: var(--rose);
  font-size: 13px;
  font-weight: 500;
  text-decoration: none;

  &:hover {
    text-decoration: underline;
  }
`;

const TextArea = styled.textarea`
  width: 100%;
  padding: 12px 14px;
  background: color-mix(in srgb, var(--ink) 5%, transparent);
  border: 1px solid var(--hairline-strong);
  border-radius: var(--r-sm);
  color: var(--ink);
  caret-color: var(--rose);
  font-size: 14px;
  font-family: inherit;
  resize: vertical;
  min-height: 120px;
  margin-bottom: 16px;

  &::placeholder {
    color: var(--ink-faint);
  }

  &:focus {
    outline: none;
    border-color: var(--rose);
  }
`;

const SubmitButton = styled.button`
  width: 100%;
  height: 46px;
  padding: 0 22px;
  background: var(--grad-candy);
  border: none;
  border-radius: var(--r-pill);
  box-shadow: var(--candy-bevel);
  color: var(--on-candy);
  font-family: var(--font-sans);
  font-size: 15px;
  font-weight: 600;
  text-transform: lowercase;
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);

  &:hover:not(:disabled) {
    transform: translateY(-2px);
  }

  &:active:not(:disabled) {
    transform: scale(0.97);
    transition-duration: var(--dur-press);
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover,
    &:active {
      transform: none;
    }
  }
`;

const SuccessIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  background: rgba(34, 197, 94, 0.2);
  border-radius: 50%;
  color: #22c55e;
  margin: 0 auto 16px;
`;

const WarningIcon = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  background: rgba(234, 179, 8, 0.2);
  border-radius: 50%;
  color: #eab308;
  margin: 0 auto 16px;
`;

const DoneButton = styled.button`
  width: 100%;
  height: 46px;
  padding: 0 22px;
  background: transparent;
  border: 1px solid var(--hairline-strong);
  border-radius: var(--r-pill);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 15px;
  font-weight: 600;
  text-transform: lowercase;
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);
  margin-top: 8px;

  &:hover {
    border-color: color-mix(in srgb, var(--rose) 60%, transparent);
  }
`;
