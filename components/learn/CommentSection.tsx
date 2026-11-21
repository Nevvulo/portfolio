import { avatarFor } from "@/lib/brand";
import { useUser } from "@clerk/nextjs";
import {
  faCrown,
  faEye,
  faFaceSmile,
  faFire,
  faFlag,
  faHeart,
  faLightbulb,
  faPaperPlane,
  faReply,
  faSpinner,
  faStar,
  faThumbsUp,
  faTrash,
} from "@fortawesome/free-solid-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useQuery as useRQ, useQueryClient } from "@tanstack/react-query";
import { formatDistanceToNow } from "date-fns";
import React, { useState } from "react";
import styled from "styled-components";
import {
  addComment,
  deleteComment,
  getCommentsForPost,
  getCommentCountForPost,
  getCommentReactionsForPost,
  getMyCommentReactionsForPost,
  getMe,
  reportComment,
  toggleCommentReaction,
} from "@/src/db/actions/blog";
import { grantCommentXp } from "@/src/db/actions/experience";
import { UserPopoutTrigger } from "../shared/UserPopout";

// Reaction types for comments
const COMMENT_REACTIONS = [
  { type: "heart" as const, icon: faHeart, label: "Heart" },
  { type: "thumbs_up" as const, icon: faThumbsUp, label: "Thumbs up" },
  { type: "fire" as const, icon: faFire, label: "Fire" },
  { type: "eyes" as const, icon: faEye, label: "Eyes" },
  { type: "thinking" as const, icon: faLightbulb, label: "Thinking" },
  { type: "laugh" as const, icon: faFaceSmile, label: "Laugh" },
];

type CommentReactionType = "heart" | "thumbs_up" | "eyes" | "fire" | "thinking" | "laugh";

// Role constants (must match auth.ts)
const ROLE_STAFF = 1;

interface CommentSectionProps {
  postId: number;
}

interface CommentAuthor {
  id: number;
  displayName: string | null;
  username: string | null;
  avatarUrl: string | null;
  tier: string | null;
  isCreator: boolean | null;
  role: number | null;
}

interface Comment {
  id: number;
  postId: number;
  authorId: number | null;
  content: string;
  parentId: number | null;
  isEdited: boolean | null;
  isDeleted: boolean | null;
  createdAt: Date;
  editedAt: Date | null;
  author: CommentAuthor | null;
  replies: (Comment & { author: CommentAuthor | null })[];
}

export function CommentSection({ postId }: CommentSectionProps) {
  const { isSignedIn } = useUser();
  const [newComment, setNewComment] = useState("");
  const [replyingTo, setReplyingTo] = useState<number | null>(null);
  const [replyContent, setReplyContent] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [offset, setOffset] = useState(0);
  const [allComments, setAllComments] = useState<Comment[]>([]);
  const [hasMore, setHasMore] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const queryClient = useQueryClient();

  // Get current user info
  const { data: currentUser } = useRQ({
    queryKey: ["me"],
    queryFn: () => getMe(),
    enabled: !!isSignedIn,
    staleTime: 60_000,
  });

  // Paginated comments
  const { data: commentsResponse } = useRQ({
    queryKey: ["comments", postId, offset],
    queryFn: () => getCommentsForPost(postId, 20, offset),
    staleTime: 10_000,
  });

  // Comment count
  const { data: commentCount } = useRQ({
    queryKey: ["comment-count", postId],
    queryFn: () => getCommentCountForPost(postId),
    staleTime: 10_000,
  });

  // Comment reactions
  const { data: commentReactions } = useRQ({
    queryKey: ["comment-reactions", postId],
    queryFn: () => getCommentReactionsForPost(postId),
    staleTime: 10_000,
  });

  const { data: myCommentReactions } = useRQ({
    queryKey: ["my-comment-reactions", postId],
    queryFn: () => getMyCommentReactionsForPost(postId),
    enabled: !!isSignedIn,
    staleTime: 10_000,
  });

  const invalidateComments = () => {
    queryClient.invalidateQueries({ queryKey: ["comments", postId] });
    queryClient.invalidateQueries({ queryKey: ["comment-count", postId] });
    queryClient.invalidateQueries({ queryKey: ["comment-reactions", postId] });
    queryClient.invalidateQueries({ queryKey: ["my-comment-reactions", postId] });
  };

  // Update local comments when response changes
  React.useEffect(() => {
    if (commentsResponse) {
      if (offset === 0) {
        setAllComments(commentsResponse.comments as Comment[]);
      } else {
        setAllComments((prev) => [...prev, ...(commentsResponse.comments as Comment[])]);
      }
      setHasMore(commentsResponse.hasMore);
      setIsLoadingMore(false);
    }
  }, [commentsResponse, offset]);

  const loadMoreComments = () => {
    if (commentsResponse?.nextCursor && !isLoadingMore) {
      setIsLoadingMore(true);
      setOffset(commentsResponse.nextCursor);
    }
  };

  // Check if current user is staff/creator
  const isStaff = currentUser?.isCreator || (currentUser?.role ?? 0) >= ROLE_STAFF;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await addComment(postId, newComment.trim());
      setNewComment("");
      grantCommentXp(postId).catch(console.error);
      invalidateComments();
    } catch (error) {
      console.error("Failed to post comment:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleReply = async (parentId: number) => {
    if (!replyContent.trim() || isSubmitting) return;

    setIsSubmitting(true);
    try {
      await addComment(postId, replyContent.trim(), parentId);
      setReplyContent("");
      setReplyingTo(null);
      grantCommentXp(postId).catch(console.error);
      invalidateComments();
    } catch (error) {
      console.error("Failed to post reply:", error);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async (commentId: number) => {
    if (!confirm("Are you sure you want to delete this comment?")) return;
    try {
      await deleteComment(commentId);
      invalidateComments();
    } catch (error) {
      console.error("Failed to delete comment:", error);
    }
  };

  const handleReport = async (commentId: number) => {
    const reason = prompt("Why are you reporting this comment?");
    if (reason === null) return;
    try {
      await reportComment(commentId, reason || undefined);
      alert("Comment reported. Thank you for helping keep our community safe.");
    } catch (error: any) {
      alert(error.message || "Failed to report comment");
    }
  };

  return (
    <Container>
      <Header>
        <Title>Comments</Title>
        <Count>{commentCount ?? 0}</Count>
      </Header>

      {/* Comment form */}
      {isSignedIn ? (
        <CommentForm onSubmit={handleSubmit}>
          <TextArea
            value={newComment}
            onChange={(e) => setNewComment(e.target.value)}
            placeholder="Share your thoughts..."
            maxLength={2000}
          />
          <FormActions>
            <CharCount $warning={newComment.length > 1800}>{newComment.length}/2000</CharCount>
            <SubmitButton type="submit" disabled={!newComment.trim() || isSubmitting}>
              {isSubmitting ? (
                <FontAwesomeIcon icon={faSpinner} spin />
              ) : (
                <>
                  <FontAwesomeIcon icon={faPaperPlane} />
                  Post
                </>
              )}
            </SubmitButton>
          </FormActions>
        </CommentForm>
      ) : (
        <SignInPrompt>
          <a href="/sign-in">Log in</a> to join the conversation.
        </SignInPrompt>
      )}

      {/* Comments list */}
      <CommentList>
        {allComments.length === 0 && !commentsResponse && (
          <LoadingState>Loading comments...</LoadingState>
        )}
        {allComments.length === 0 && commentsResponse && (
          <EmptyState>No comments yet. Start the conversation.</EmptyState>
        )}
        {allComments.map((comment) => (
          <CommentItem
            key={comment.id}
            comment={comment}
            currentUserId={currentUser?.id}
            isStaff={isStaff}
            isSignedIn={!!isSignedIn}
            onDelete={handleDelete}
            onReport={handleReport}
            onReply={(id) => {
              setReplyingTo(id);
              setReplyContent("");
            }}
            replyingTo={replyingTo}
            replyContent={replyContent}
            setReplyContent={setReplyContent}
            handleReply={handleReply}
            isSubmitting={isSubmitting}
            reactions={commentReactions?.[String(comment.id)]}
            myReaction={myCommentReactions?.[String(comment.id)]}
            onToggleReaction={async (commentId, type) => {
              await toggleCommentReaction(commentId, postId, type);
              invalidateComments();
            }}
            allReactions={commentReactions}
            allMyReactions={myCommentReactions}
            postId={postId}
          />
        ))}
        {hasMore && (
          <LoadMoreButton onClick={loadMoreComments} disabled={isLoadingMore}>
            {isLoadingMore ? <FontAwesomeIcon icon={faSpinner} spin /> : "load more comments"}
          </LoadMoreButton>
        )}
      </CommentList>
    </Container>
  );
}

interface CommentItemProps {
  comment: Comment;
  currentUserId?: number;
  isStaff: boolean;
  isSignedIn: boolean;
  onDelete: (id: number) => void;
  onReport: (id: number) => void;
  onReply: (id: number) => void;
  replyingTo: number | null;
  replyContent: string;
  setReplyContent: (content: string) => void;
  handleReply: (parentId: number) => void;
  isSubmitting: boolean;
  isReply?: boolean;
  reactions?: { counts: Record<string, number>; total: number };
  myReaction?: string;
  onToggleReaction: (commentId: number, type: CommentReactionType) => void;
  // Full maps for nested replies
  allReactions?: Record<string, { counts: Record<string, number>; total: number }>;
  allMyReactions?: Record<string, string>;
  postId: number;
}

function CommentItem({
  comment,
  currentUserId,
  isStaff,
  isSignedIn,
  onDelete,
  onReport,
  onReply,
  replyingTo,
  replyContent,
  setReplyContent,
  handleReply,
  isSubmitting,
  isReply = false,
  reactions,
  myReaction,
  onToggleReaction,
  allReactions,
  allMyReactions,
  postId,
}: CommentItemProps) {
  const [showActions, setShowActions] = useState(false);

  // Check if current user is the author of this comment
  const isAuthor = currentUserId && comment.author?.id === currentUserId;
  // Can delete if author of the comment OR is staff
  const canDelete = isAuthor || isStaff;

  return (
    <CommentCard
      $isReply={isReply}
      onMouseEnter={() => setShowActions(true)}
      onMouseLeave={() => setShowActions(false)}
    >
      <CommentHeader>
        <AuthorInfo>
          {comment.author?.id ? (
            <AuthorTrigger userId={comment.author.id}>
              {avatarFor(comment.author) ? (
                <Avatar src={avatarFor(comment.author) ?? ""} alt={comment.author.displayName || ""} />
              ) : (
                <AvatarPlaceholder>
                  {comment.author.displayName?.charAt(0) || "?"}
                </AvatarPlaceholder>
              )}
            </AuthorTrigger>
          ) : (
            <AvatarPlaceholder>?</AvatarPlaceholder>
          )}
          <AuthorMeta>
            <AuthorName>
              {comment.author?.id ? (
                <AuthorNameTrigger userId={comment.author.id}>
                  {comment.author.displayName || "Unknown"}
                </AuthorNameTrigger>
              ) : (
                "Unknown"
              )}
              {comment.author?.isCreator && <StaffBadge>staff</StaffBadge>}
              {comment.author?.tier === "tier1" && (
                <TierBadge $tier="tier1">
                  <FontAwesomeIcon icon={faStar} />
                  Super Legend
                </TierBadge>
              )}
              {comment.author?.tier === "tier2" && (
                <TierBadge $tier="tier2">
                  <FontAwesomeIcon icon={faCrown} />
                  Super Legend II
                </TierBadge>
              )}
            </AuthorName>
            <Timestamp>
              {formatDistanceToNow(new Date(comment.createdAt), { addSuffix: true })}
              {comment.isEdited && <EditedLabel>(edited)</EditedLabel>}
            </Timestamp>
          </AuthorMeta>
        </AuthorInfo>

        {/* Hover actions */}
        <Actions $visible={showActions}>
          {isSignedIn && !isReply && (
            <ActionButton onClick={() => onReply(comment.id)} title="Reply">
              <FontAwesomeIcon icon={faReply} />
            </ActionButton>
          )}
          {isSignedIn && !isAuthor && (
            <ActionButton onClick={() => onReport(comment.id)} title="Report" $danger>
              <FontAwesomeIcon icon={faFlag} />
            </ActionButton>
          )}
          {canDelete && (
            <ActionButton onClick={() => onDelete(comment.id)} title="Delete" $danger>
              <FontAwesomeIcon icon={faTrash} />
            </ActionButton>
          )}
        </Actions>
      </CommentHeader>

      <CommentContent>{comment.content}</CommentContent>

      {/* Reactions bar - only show for signed in users */}
      {isSignedIn && (
        <ReactionRow>
          {COMMENT_REACTIONS.map(({ type, icon, label }) => {
            const count = reactions?.counts[type] || 0;
            const isActive = myReaction === type;
            return (
              <ReactionChip
                key={type}
                $active={isActive}
                onClick={() => onToggleReaction(comment.id, type)}
                title={label}
              >
                <FontAwesomeIcon icon={icon} />
                {count > 0 && <span>{count}</span>}
              </ReactionChip>
            );
          })}
        </ReactionRow>
      )}

      {/* Reply form */}
      {replyingTo === comment.id && (
        <ReplyForm>
          <ReplyInput
            value={replyContent}
            onChange={(e) => setReplyContent(e.target.value)}
            placeholder="Write a reply..."
            maxLength={2000}
          />
          <ReplyActions>
            <CancelButton onClick={() => onReply(null as any)}>Cancel</CancelButton>
            <ReplyButton
              onClick={() => handleReply(comment.id)}
              disabled={!replyContent.trim() || isSubmitting}
            >
              {isSubmitting ? <FontAwesomeIcon icon={faSpinner} spin /> : "Reply"}
            </ReplyButton>
          </ReplyActions>
        </ReplyForm>
      )}

      {/* Nested replies */}
      {comment.replies?.length > 0 && (
        <RepliesContainer>
          {comment.replies.map((reply) => (
            <CommentItem
              key={reply.id}
              comment={{ ...reply, replies: [] }}
              currentUserId={currentUserId}
              isStaff={isStaff}
              isSignedIn={isSignedIn}
              onDelete={onDelete}
              onReport={onReport}
              onReply={onReply}
              replyingTo={replyingTo}
              replyContent={replyContent}
              setReplyContent={setReplyContent}
              handleReply={handleReply}
              isSubmitting={isSubmitting}
              isReply
              reactions={allReactions?.[String(reply.id)]}
              myReaction={allMyReactions?.[String(reply.id)]}
              onToggleReaction={onToggleReaction}
              allReactions={allReactions}
              allMyReactions={allMyReactions}
              postId={postId}
            />
          ))}
        </RepliesContainer>
      )}
    </CommentCard>
  );
}

// Styled Components
const Container = styled.div`
  width: 100%;
  padding: 40px 0;
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 24px;
`;

/* H3 recipe (spec §3.3) */
const Title = styled.h2`
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: clamp(24px, 1vw + 18px, 30px);
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.15;
  text-transform: lowercase;
  color: var(--ink);
`;

const Count = styled.span`
  background: color-mix(in srgb, var(--rose) 13%, transparent);
  color: var(--rose);
  padding: 4px 12px;
  border-radius: var(--r-pill);
  font-size: 13.5px;
  font-weight: 600;
  font-family: var(--font-sans);
  font-variant-numeric: tabular-nums;
`;

const CommentForm = styled.form`
  margin-bottom: 32px;
`;

const TextArea = styled.textarea`
  width: 100%;
  min-height: 120px;
  padding: 16px;
  border-radius: var(--r-md);
  border: 1px solid var(--hairline-strong);
  background: color-mix(in srgb, var(--bg-raised) 70%, transparent);
  color: var(--ink);
  caret-color: var(--rose);
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.6;
  resize: vertical;
  transition: border-color var(--dur-micro) var(--ease-silk);

  &:focus {
    outline: none;
    border-color: var(--rose);
  }

  &::placeholder {
    color: var(--ink-faint);
  }
`;

const FormActions = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-top: 12px;
`;

const CharCount = styled.span<{ $warning: boolean }>`
  font-size: 13.5px;
  color: ${(props) => (props.$warning ? "#ff6b6b" : "var(--ink-faint)")};
  font-family: var(--font-sans);
  font-variant-numeric: tabular-nums;
`;

const SubmitButton = styled.button`
  display: flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  padding: 0 16px;
  border-radius: var(--r-pill);
  border: none;
  background: var(--grad-candy);
  box-shadow: var(--candy-bevel);
  color: var(--on-candy);
  font-family: var(--font-sans);
  font-size: 13.5px;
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

/* A plain muted line, no box */
const SignInPrompt = styled.p`
  margin: 0 0 32px;
  font-family: var(--font-sans);
  font-size: 15px;
  line-height: 1.6;
  color: var(--ink-muted);

  a {
    color: var(--rose);
    text-decoration: none;
    font-weight: 600;

    &:hover {
      text-decoration: underline;
    }
  }
`;

/* Comments are typographic rows (spec §7.5: no cards for text lists),
   separated by hairlines */
const CommentList = styled.div`
  display: flex;
  flex-direction: column;
`;

const EmptyState = styled.div`
  text-align: center;
  padding: 40px;
  color: var(--ink-muted);
  font-size: 15px;
`;

const LoadingState = styled.div`
  text-align: center;
  padding: 40px;
  color: var(--ink-muted);
  font-size: 15px;
  opacity: 0.7;
`;

const LoadMoreButton = styled.button`
  width: 100%;
  padding: 12px 20px;
  margin-top: 16px;
  border-radius: var(--r-pill);
  border: 1px solid var(--hairline-strong);
  background: transparent;
  color: var(--ink-muted);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);

  &:hover:not(:disabled) {
    color: var(--ink);
    border-color: color-mix(in srgb, var(--rose) 60%, transparent);
  }

  &:disabled {
    opacity: 0.6;
    cursor: not-allowed;
  }
`;

/* Top-level comments are rows ruled off by a hairline; replies hang off the
   2px rule of their RepliesContainer */
const CommentCard = styled.div<{ $isReply?: boolean }>`
  padding: ${(props) => (props.$isReply ? "4px 0" : "20px 0")};
  border-top: ${(props) => (props.$isReply ? "none" : "1px solid var(--hairline)")};
`;

const CommentHeader = styled.div`
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  margin-bottom: 12px;
`;

const AuthorInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
`;

const Avatar = styled.img`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  object-fit: cover;
`;

const AvatarPlaceholder = styled.div`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: color-mix(in srgb, var(--rose-fill) 20%, transparent);
  color: var(--rose);
  display: flex;
  align-items: center;
  justify-content: center;
  font-weight: 600;
  font-size: 16px;
`;

const AuthorMeta = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
`;

const AuthorName = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-weight: 600;
  color: var(--ink);
  font-size: 14px;
  flex-wrap: wrap;
  row-gap: 4px;
`;

const AuthorTrigger = styled(UserPopoutTrigger)`
  flex-shrink: 0;
`;

const AuthorNameTrigger = styled(UserPopoutTrigger)`
  font-weight: 600;
  color: var(--ink);

  &:hover {
    text-decoration: underline;
  }
`;

const StaffBadge = styled.span`
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 600;
  text-transform: lowercase;
  color: var(--honey);
`;

const TierBadge = styled.span<{ $tier: string }>`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 20px;
  padding: 0 8px;
  /* supporter tiers: honey for super legend II, lilac otherwise */
  background: ${(props) =>
    props.$tier === "tier2"
      ? "color-mix(in srgb, var(--honey-fill) 16%, transparent)"
      : "color-mix(in srgb, var(--lilac) 13%, transparent)"};
  border: 1px solid
    ${(props) =>
      props.$tier === "tier2"
        ? "color-mix(in srgb, var(--honey) 35%, transparent)"
        : "color-mix(in srgb, var(--lilac) 30%, transparent)"};
  border-radius: var(--r-pill);
  font-size: 11px;
  font-family: var(--font-sans);
  font-weight: 600;
  text-transform: lowercase;
  color: ${(props) => (props.$tier === "tier2" ? "var(--honey)" : "var(--lilac)")};
  white-space: nowrap;
  flex-shrink: 0;

  svg {
    width: 10px;
    height: 10px;
    flex-shrink: 0;
  }
`;

const Timestamp = styled.span`
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--ink-muted);
`;

const EditedLabel = styled.span`
  margin-left: 4px;
  font-style: italic;
`;

const Actions = styled.div<{ $visible: boolean }>`
  display: flex;
  gap: 4px;
  opacity: ${(props) => (props.$visible ? 1 : 0)};
  transition: opacity 0.15s ease;
`;

const ActionButton = styled.button<{ $danger?: boolean }>`
  padding: 6px 10px;
  border-radius: var(--r-xs);
  border: none;
  background: color-mix(in srgb, var(--ink) 5%, transparent);
  color: ${(props) => (props.$danger ? "#ff6b6b" : "var(--ink-muted)")};
  font-size: 12px;
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);

  &:hover {
    background: ${(props) =>
      props.$danger
        ? "color-mix(in srgb, var(--danger) 15%, transparent)"
        : "color-mix(in srgb, var(--ink) 10%, transparent)"};
    color: ${(props) => (props.$danger ? "#ff6b6b" : "var(--ink)")};
  }
`;

const CommentContent = styled.p`
  margin: 0;
  color: var(--ink-muted);
  font-size: 14px;
  line-height: 1.6;
  white-space: pre-wrap;
`;

const ReplyForm = styled.div`
  margin-top: 16px;
  padding-top: 16px;
  border-top: 1px solid var(--hairline);
`;

const ReplyInput = styled.textarea`
  width: 100%;
  min-height: 80px;
  padding: 12px;
  border-radius: var(--r-xs);
  border: 1px solid var(--hairline);
  background: color-mix(in srgb, var(--ink) 3%, transparent);
  color: var(--ink);
  font-family: var(--font-sans);
  font-size: 14px;
  line-height: 1.5;
  resize: vertical;

  &:focus {
    outline: none;
    border-color: var(--rose);
  }

  &::placeholder {
    color: var(--ink-faint);
  }
`;

const ReplyActions = styled.div`
  display: flex;
  justify-content: flex-end;
  gap: 8px;
  margin-top: 8px;
`;

const CancelButton = styled.button`
  padding: 8px 16px;
  border-radius: var(--r-xs);
  border: 1px solid var(--hairline-strong);
  background: transparent;
  color: var(--ink-muted);
  font-size: 13px;
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);

  &:hover {
    background: color-mix(in srgb, var(--ink) 5%, transparent);
  }
`;

const ReplyButton = styled.button`
  height: 34px;
  padding: 0 14px;
  border-radius: var(--r-pill);
  border: none;
  background: var(--grad-candy);
  box-shadow: var(--candy-bevel);
  color: var(--on-candy);
  font-family: var(--font-sans);
  font-size: 13.5px;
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

const RepliesContainer = styled.div`
  margin-top: 16px;
  margin-left: 24px;
  padding-left: 16px;
  border-left: 2px solid var(--hairline);
  display: flex;
  flex-direction: column;
  gap: 12px;
`;

const ReactionRow = styled.div`
  display: flex;
  gap: 6px;
  margin-top: 12px;
  flex-wrap: wrap;
`;

const ReactionChip = styled.button<{ $active: boolean }>`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  padding: 4px 8px;
  min-width: 42px;
  height: 26px;
  border-radius: var(--r-pill);
  border: 1px solid ${(props) =>
    props.$active ? "color-mix(in srgb, var(--rose) 55%, transparent)" : "var(--hairline)"};
  background: ${(props) =>
    props.$active
      ? "color-mix(in srgb, var(--rose-fill) 15%, transparent)"
      : "color-mix(in srgb, var(--ink) 3%, transparent)"};
  color: ${(props) => (props.$active ? "var(--rose)" : "var(--ink-muted)")};
  font-size: 12px;
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);

  &:hover:not(:disabled) {
    background: color-mix(in srgb, var(--ink) 8%, transparent);
    border-color: var(--hairline-strong);
    color: var(--ink-muted);
  }

  &:disabled {
    cursor: not-allowed;
    opacity: 0.5;
  }

  span {
    font-family: var(--font-sans);
    font-size: 11px;
    font-variant-numeric: tabular-nums;
    min-width: 8px;
  }
`;

export default CommentSection;
