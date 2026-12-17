import { formatDistanceToNow } from "date-fns";
import { AnimatePresence, m } from "framer-motion";
import { MessageSquare, Send, X } from "lucide-react";
import type React from "react";
import { useCallback, useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import styled from "styled-components";
import { UserPopoutTrigger } from "@/components/shared/UserPopout";
import { LOUNGE_COLORS } from "@/constants/theme";

interface Comment {
  id: string;
  content: string;
  createdAt: number;
  isEdited: boolean;
  author: {
    id: string;
    displayName: string;
    username?: string;
    avatarUrl?: string;
    tier: string;
    isCreator: boolean;
  } | null;
  replies?: Comment[];
}

interface HighlightAuthor {
  id: string;
  displayName: string;
  username?: string;
  avatarUrl?: string;
}

interface InlineCommentBubbleProps {
  /** The highlight this bubble is for */
  highlightId: string;
  /** The highlighted text to quote */
  highlightedText: string;
  /** Bounding rect of the highlight element */
  rect: DOMRect | null;
  /** Whether the bubble is expanded */
  isExpanded: boolean;
  /** Comments on this highlight */
  comments: Comment[];
  /** Whether user is signed in */
  isSignedIn: boolean;
  /** Toggle expanded state */
  onToggle: () => void;
  /** Submit a new comment */
  onSubmit: (content: string) => void;
  /** Close the bubble */
  onClose: () => void;
  /** Is submitting */
  isSubmitting?: boolean;
  /** Whether this is a reaction-only highlight (no comments allowed) */
  isReactionOnly?: boolean;
  /** Author of the highlight */
  highlightAuthor?: HighlightAuthor | null;
}

export function InlineCommentBubble({
  highlightId: _highlightId,
  highlightedText: _highlightedText,
  rect,
  isExpanded,
  comments,
  isSignedIn,
  onToggle,
  onSubmit,
  onClose,
  isSubmitting = false,
  isReactionOnly = false,
  highlightAuthor,
}: InlineCommentBubbleProps) {
  const [inputValue, setInputValue] = useState("");
  const [mounted, setMounted] = useState(false);
  const [bubbleWidth, setBubbleWidth] = useState(320);
  const inputRef = useRef<HTMLTextAreaElement>(null);
  const bubbleRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Measure actual bubble width after render
  useEffect(() => {
    if (bubbleRef.current && isExpanded) {
      const width = bubbleRef.current.offsetWidth;
      if (width > 0 && width !== bubbleWidth) {
        setBubbleWidth(width);
      }
    }
  }, [isExpanded, bubbleWidth]);

  // Focus input when expanded
  useEffect(() => {
    if (isExpanded && inputRef.current) {
      setTimeout(() => inputRef.current?.focus(), 100);
    }
  }, [isExpanded]);

  // Handle click outside
  useEffect(() => {
    if (!isExpanded) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (bubbleRef.current && !bubbleRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isExpanded, onClose]);

  const handleSubmit = useCallback(() => {
    if (!inputValue.trim() || isSubmitting) return;
    onSubmit(inputValue.trim());
    setInputValue("");
  }, [inputValue, isSubmitting, onSubmit]);

  const handleKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter" && !e.shiftKey) {
        e.preventDefault();
        handleSubmit();
      }
      if (e.key === "Escape") {
        onClose();
      }
    },
    [handleSubmit, onClose],
  );

  // Calculate position (viewport coordinates for fixed positioning)
  // Returns LEFT EDGE position - no transform used
  const getPosition = useCallback(() => {
    if (!rect) return { top: 0, left: 0, showBelow: false };

    const BUBBLE_HEIGHT = 200;
    const PADDING = 8;
    const GAP = 12;

    const viewportWidth = window.innerWidth;
    const viewportHeight = window.innerHeight;

    // Calculate ideal center point
    const highlightCenter = rect.left + rect.width / 2;

    // Calculate left edge if centered
    let leftEdge = highlightCenter - bubbleWidth / 2;

    // Clamp: left edge can't go below PADDING
    if (leftEdge < PADDING) {
      leftEdge = PADDING;
    }

    // Clamp: right edge can't exceed viewport - PADDING
    const rightEdge = leftEdge + bubbleWidth;
    if (rightEdge > viewportWidth - PADDING) {
      leftEdge = viewportWidth - PADDING - bubbleWidth;
    }

    // Final safety: ensure left edge is never negative
    if (leftEdge < PADDING) {
      leftEdge = PADDING;
    }

    // Position above the highlight by default
    let top = rect.top - BUBBLE_HEIGHT - GAP;
    let showBelow = false;

    // If would go above viewport, show below the highlight
    if (top < PADDING) {
      top = rect.bottom + GAP;
      showBelow = true;
    }

    // Ensure doesn't go below viewport
    if (top + BUBBLE_HEIGHT > viewportHeight - PADDING) {
      top = viewportHeight - BUBBLE_HEIGHT - PADDING;
    }

    // Ensure doesn't go above viewport
    if (top < PADDING) {
      top = PADDING;
    }

    return { top, left: leftEdge, showBelow };
  }, [rect, bubbleWidth]);

  if (!mounted || !rect) return null;

  const position = getPosition();

  // Collapsed state - just show count badge (in portal with fixed positioning)
  if (!isExpanded) {
    return createPortal(
      <CollapsedBubble
        style={{
          top: position.top,
          left: position.left,
        }}
        onClick={onToggle}
        whileHover={{ scale: 1.05 }}
        whileTap={{ scale: 0.95 }}
        title={`${comments.length} comment${comments.length !== 1 ? "s" : ""}`}
      >
        <MessageSquare size={12} />
        {comments.length > 0 && <Count>{comments.length}</Count>}
      </CollapsedBubble>,
      document.body,
    );
  }

  // Expanded bubble with comments and input
  return createPortal(
    <AnimatePresence>
      <BubbleContainer
        ref={bubbleRef}
        initial={{ opacity: 0, scale: 0.95, y: position.showBelow ? -10 : 10 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.95, y: position.showBelow ? -10 : 10 }}
        transition={{ duration: 0.15 }}
        style={{
          top: position.top,
          left: position.left,
        }}
      >
        <BubbleHeader>
          {highlightAuthor && (
            <HighlightAuthorSection>
              <UserPopoutTrigger userId={highlightAuthor.id}>
                <HighlightAuthorAvatar
                  src={highlightAuthor.avatarUrl || "/default-avatar.png"}
                  alt={highlightAuthor.displayName}
                />
              </UserPopoutTrigger>
              <UserPopoutTrigger userId={highlightAuthor.id}>
                <HighlightAuthorInfo>
                  <HighlightAuthorName>{highlightAuthor.displayName}</HighlightAuthorName>
                  <HighlightedLabel>highlighted</HighlightedLabel>
                </HighlightAuthorInfo>
              </UserPopoutTrigger>
            </HighlightAuthorSection>
          )}
          <CloseButton onClick={onClose}>
            <X size={14} />
          </CloseButton>
        </BubbleHeader>

        {comments.length > 0 && (
          <CommentsList>
            {comments.map((comment) => (
              <CommentItem key={comment.id.toString()}>
                {comment.author ? (
                  <UserPopoutTrigger userId={comment.author.id}>
                    <CommentAvatar
                      src={comment.author.avatarUrl || "/default-avatar.png"}
                      alt={comment.author.displayName}
                    />
                  </UserPopoutTrigger>
                ) : (
                  <CommentAvatar src="/default-avatar.png" alt="User" />
                )}
                <CommentContent>
                  <CommentHeader>
                    {comment.author ? (
                      <UserPopoutTrigger userId={comment.author.id}>
                        <AuthorName $isCreator={comment.author.isCreator}>
                          {comment.author.displayName}
                        </AuthorName>
                      </UserPopoutTrigger>
                    ) : (
                      <AuthorName>Unknown</AuthorName>
                    )}
                    <CommentTime>
                      {formatDistanceToNow(comment.createdAt, { addSuffix: true })}
                      {comment.isEdited && " (edited)"}
                    </CommentTime>
                  </CommentHeader>
                  <CommentText>{comment.content}</CommentText>
                </CommentContent>
              </CommentItem>
            ))}
          </CommentsList>
        )}

        {!isReactionOnly &&
          (isSignedIn ? (
            <InputWrapper>
              <CommentInput
                ref={inputRef}
                value={inputValue}
                onChange={(e) => setInputValue(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Add a comment..."
                rows={1}
                maxLength={2000}
                disabled={isSubmitting}
              />
              <SubmitButton
                onClick={handleSubmit}
                disabled={!inputValue.trim() || isSubmitting}
                whileHover={{ scale: 1.05 }}
                whileTap={{ scale: 0.95 }}
              >
                <Send size={14} />
              </SubmitButton>
            </InputWrapper>
          ) : (
            <SignInPrompt>Sign in to comment</SignInPrompt>
          ))}
      </BubbleContainer>
    </AnimatePresence>,
    document.body,
  );
}

const CollapsedBubble = styled(m.button)`
  position: fixed;
  display: flex;
  align-items: center;
  gap: 4px;
  padding: 4px 8px;
  border-radius: var(--r-sm);
  border: none;
  background: color-mix(in srgb, var(--bg-raised) 94%, transparent);
  color: var(--ink-muted);
  font-size: 11px;
  cursor: pointer;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.3);
  z-index: 1001;

  &:hover {
    background: color-mix(in srgb, var(--rose-fill) 30%, transparent);
    color: var(--ink);
  }
`;

const Count = styled.span`
  font-weight: 600;
`;

const BubbleContainer = styled(m.div)`
  position: fixed;
  width: 320px;
  max-height: 400px;
  border-radius: var(--r-sm);
  background: color-mix(in srgb, var(--bg-raised) 95%, transparent);
  border: 1px solid var(--hairline);
  box-shadow: var(--surface-shadow);
  z-index: 1002;
  display: flex;
  flex-direction: column;
  overflow: hidden;
`;

const BubbleHeader = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px;
  border-bottom: 1px solid var(--hairline);
  gap: 8px;
`;

const HighlightAuthorSection = styled.div`
  display: flex;
  align-items: center;
  gap: 10px;
  flex: 1;
  min-width: 0;
`;

const HighlightAuthorAvatar = styled.img`
  width: 32px;
  height: 32px;
  border-radius: 50%;
  object-fit: cover;
  cursor: pointer;
  transition: opacity 0.15s var(--ease-silk);

  &:hover {
    opacity: 0.8;
  }
`;

const HighlightAuthorInfo = styled.div`
  display: flex;
  align-items: baseline;
  gap: 6px;
  cursor: pointer;
`;

const HighlightAuthorName = styled.span`
  font-size: 13px;
  font-weight: 600;
  color: var(--ink);

  &:hover {
    color: var(--rose);
  }
`;

const HighlightedLabel = styled.span`
  font-size: 12px;
  color: var(--ink-faint);
`;

const CloseButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  border-radius: var(--r-xs);
  border: none;
  background: transparent;
  color: var(--ink-faint);
  cursor: pointer;
  flex-shrink: 0;

  &:hover {
    background: color-mix(in srgb, var(--ink) 10%, transparent);
    color: var(--ink);
  }
`;

const CommentsList = styled.div`
  flex: 1;
  overflow-y: auto;
  padding: 8px 0;
  max-height: 240px;
`;

const CommentItem = styled.div`
  display: flex;
  gap: 8px;
  padding: 8px 12px;

  &:hover {
    background: color-mix(in srgb, var(--ink) 3%, transparent);
  }
`;

const CommentAvatar = styled.img`
  width: 28px;
  height: 28px;
  border-radius: 50%;
  object-fit: cover;
  flex-shrink: 0;
  cursor: pointer;
  transition: opacity 0.15s var(--ease-silk);

  &:hover {
    opacity: 0.8;
  }
`;

const CommentContent = styled.div`
  flex: 1;
  min-width: 0;
`;

const CommentHeader = styled.div`
  display: flex;
  align-items: baseline;
  gap: 6px;
  margin-bottom: 2px;
`;

const AuthorName = styled.span<{ $isCreator?: boolean }>`
  font-size: 12px;
  font-weight: 600;
  color: ${(props) => (props.$isCreator ? LOUNGE_COLORS.tier2 : "var(--ink)")};
  cursor: pointer;

  &:hover {
    color: var(--rose);
  }
`;

const CommentTime = styled.span`
  font-size: 10px;
  color: var(--ink-faint);
`;

const CommentText = styled.p`
  margin: 0;
  font-size: 13px;
  color: var(--ink);
  line-height: 1.4;
  word-break: break-word;
`;

const InputWrapper = styled.div`
  display: flex;
  align-items: flex-end;
  gap: 8px;
  padding: 12px;
  border-top: 1px solid var(--hairline);
`;

const CommentInput = styled.textarea`
  flex: 1;
  min-height: 36px;
  max-height: 100px;
  padding: 8px 12px;
  border-radius: var(--r-xs);
  border: 1px solid var(--hairline);
  background: color-mix(in srgb, var(--ink) 4%, transparent);
  color: var(--ink);
  font-size: 13px;
  font-family: inherit;
  resize: none;
  outline: none;

  &::placeholder {
    color: var(--ink-faint);
  }

  &:focus {
    border-color: var(--rose);
  }

  &:disabled {
    opacity: 0.6;
  }
`;

const SubmitButton = styled(m.button)`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: var(--r-pill);
  border: none;
  background: var(--grad-candy);
  box-shadow: var(--candy-bevel);
  color: var(--on-candy);
  cursor: pointer;
  flex-shrink: 0;

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
`;

const SignInPrompt = styled.p`
  margin: 0;
  padding: 12px;
  text-align: center;
  font-size: 12px;
  color: var(--ink-faint);
  border-top: 1px solid var(--hairline);
`;

export default InlineCommentBubble;
