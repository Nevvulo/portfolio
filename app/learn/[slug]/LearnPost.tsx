"use client";

import { PageFooter } from "@/components/editorial/Colophon";
import { scrollBehavior } from "@/lib/motion";
import { useUser } from "@/src/lib/auth";
import { faDev, faHashnode, faMedium } from "@fortawesome/free-brands-svg-icons";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { useQuery as useRQ, useQueryClient } from "@tanstack/react-query";
import { m, useReducedMotion, useScroll, useSpring, useTransform } from "framer-motion";
import { FileText, Lock, Share2 } from "lucide-react";
import { memo, useCallback, useEffect, useRef, useState } from "react";
import styled, { createGlobalStyle } from "styled-components";
import { CircleIndicator } from "@/components/blog/circle-indicator";
import { Label, Labels } from "@/components/blog/labels";
import { PostHeader } from "@/components/blog/post-header";
import { PostHeroImg } from "@/components/blog/post-hero-img";
import { PostSubheader } from "@/components/blog/post-sub-header";
import { Container } from "@/components/container";
import { IconLink } from "@/components/generics";
import { Avatar } from "@/components/generics/avatar";
import { Annotation } from "@/components/decor/Annotation";
import { Divider } from "@/components/decor/Divider";
import { BlogView } from "@/components/layout/blog";
import { BentoCard } from "@/components/learn/BentoCard";
import { CommentSection } from "@/components/learn/CommentSection";
import {
  HighlightCount,
  HighlightModal,
  HighlightOverlay,
  InlineCommentBubble,
  SelectionCommentInput,
  SelectionToolbar,
  type TextAnchor,
  useTextSelection,
} from "@/components/learn/highlights";
import { MobileTOCBar } from "@/components/learn/MobileTOCBar";
import { CreditsModal, ShareModal } from "@/components/learn/modals";
import { ReactionBar } from "@/components/learn/ReactionBar";
import { TableOfContents, type TOCItem } from "@/components/learn/TableOfContents";
import { FloatingToolbar, MobileToolbarContent, ReportModal } from "@/components/learn/toolbar";
import { useArticleWatchTime } from "@/components/learn/useArticleWatchTime";
import { useTimeTracking } from "@/components/learn/useTimeTracking";
import { FadeUp, FadeUpGroup } from "@/components/motion/FadeUp";
import {
  UserPopout,
  UserPopoutProvider,
  UserPopoutTrigger,
} from "@/components/shared/UserPopout";
import { SimpleNavbar } from "@/components/navbar/simple";
import { Button } from "@/components/ui/Button";
import { TextLink } from "@/components/ui/TextLink";
import { useVeil } from "@/lib/veil-store";
import { avatarFor } from "@/lib/brand";
import {
  getMe,
  getPostsBySlugs,
  getHighlightsForPostAction,
  getHighlightCountsForPost,
  getHighlightsWithDetailsForPost,
  getHighlightReactionsForPost,
  getHighlightCommentCountsForPost,
  getCommentsForHighlight,
  createHighlight,
  deleteHighlight,
  createContentComment,
  reactToHighlight,
  recordView,
} from "@/src/db/actions/blog";
import { grantPostViewXp } from "@/src/db/actions/experience";
import type { DiscordWidget } from "@/types/discord";

interface AuthorInfo {
  id: number;
  displayName: string | null;
  username?: string | null;
  avatarUrl?: string | null;
  isCreator?: boolean | null;
}

interface PostData {
  id: number;
  slug: string;
  title: string;
  description: string;
  body: string | null;
  contentType: "article" | "video" | "news" | "opinion";
  coverImage?: string | null;
  coverAuthor?: string | null;
  coverAuthorUrl?: string | null;
  coverGradientIntensity?: number | null;
  youtubeId?: string | null;
  labels: unknown; // JSONB
  difficulty?: "beginner" | "intermediate" | "advanced" | null;
  readTimeMins?: number | null;
  publishedAt?: Date | null;
  mediumUrl?: string | null;
  hashnodeUrl?: string | null;
  devToUrl?: string | null;
  visibility?: string | null;
  status?: string | null;
  aiDisclosureStatus?: string | null;
  createdAt?: Date | null;
  author?: AuthorInfo | null;
  hasAccess?: boolean;
  requiredTier?: string;
}

/**
 * Article-only faces (spec §3.1): Playfair Display (opinion titles, drop cap)
 * and Stack Sans Text (article body). React hoists the link into <head>.
 */
const ARTICLE_FONTS_URL =
  "https://fonts.googleapis.com/css2?family=Playfair+Display:wght@400;700;800;900&family=Stack+Sans+Text:wght@200..700&display=swap";

/**
 * The reading face: set as `--font-sans` on the reading surface only (the
 * masthead and the article body), so the site chrome around it — buttons,
 * meta, TOC, toolbar, modals, comments — keeps Figtree (spec §3.1, §3.3)
 */
const ARTICLE_SANS = `"Stack Sans Text", -apple-system, BlinkMacSystemFont, "Segoe UI", "Oxygen", "Ubuntu",
  "Cantarell", "Helvetica Neue", sans-serif`;

/**
 * Masthead entrance (spec §5.4): the eyebrow/byline at 0, the title at 80, the
 * description (or date and author) at 260, the actions at 340, then the first
 * content block at 420
 */
const MASTHEAD_MS = { title: 80, lede: 260, actions: 340, firstBlock: 420 } as const;

type LearnPostProps = {
  post: PostData | null;
  contentHtml: string | null;
  discordWidget: DiscordWidget | null;
  enableTitleAnimation: boolean;
  hasDuplicateTitle: boolean;
  hasDuplicateDescription: boolean;
};

export default function LearnPost({
  post,
  contentHtml,
  discordWidget,
  enableTitleAnimation,
  hasDuplicateTitle,
  hasDuplicateDescription,
}: LearnPostProps) {
  const [, setCompleted] = useState(false);

  // Background: calm and still while reading (spec §10.2 "/learn/[slug]")
  useVeil({ intensity: 0.4, dimTo: 1, motion: "still", warm: 0, heroBoost: false });

  // Track time on site for XP
  useTimeTracking();

  // Track article watch time for recommendations
  useArticleWatchTime({ postId: post?.id, enabled: !!post?.id });

  // Get similar articles via vector search (with session-based exclusion to avoid loops)
  const [similarSlugs, setSimilarSlugs] = useState<string[]>([]);

  const postLabels = (post?.labels ?? []) as string[];

  useEffect(() => {
    if (!post || (post.contentType !== "article" && post.contentType !== "opinion")) return;

    // Track viewed articles in sessionStorage to break recommendation loops
    let viewed: string[] = [];
    try {
      const VIEWED_KEY = "learn_viewed_articles";
      const viewedRaw = sessionStorage.getItem(VIEWED_KEY);
      viewed = viewedRaw ? JSON.parse(viewedRaw) : [];

      // Add current article to viewed list (keep last 20 to avoid unbounded growth)
      if (!viewed.includes(post.slug)) {
        viewed.push(post.slug);
        if (viewed.length > 20) viewed.shift();
        sessionStorage.setItem(VIEWED_KEY, JSON.stringify(viewed));
      }
    } catch {
      // sessionStorage not available (SSR, incognito, etc.)
      viewed = [post.slug];
    }

    fetch("/api/recommendations/similar", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        title: post.title,
        description: post.description,
        labels: postLabels,
        currentSlug: post.slug,
        excludeSlugs: viewed, // Exclude previously viewed articles
      }),
    })
      .then((res) => res.json())
      .then((data) => {
        if (data.similar) {
          setSimilarSlugs(data.similar.map((s: { id: string }) => s.id));
        }
      })
      .catch(() => {});
  }, [post?.slug, post?.title, post?.description, post?.labels, post?.contentType]);

  const { data: similarArticles } = useRQ({
    queryKey: ["similar-articles", similarSlugs],
    queryFn: () => getPostsBySlugs(similarSlugs),
    enabled: similarSlugs.length > 0,
    staleTime: 60_000,
  });

  // Record view and grant XP when post loads
  useEffect(() => {
    if (post?.id) {
      recordView(post.id);
      grantPostViewXp(post.id);
    }
  }, [post?.id]);

  // Not found
  if (!post) {
    return (
      <BlogView>
        <SimpleNavbar backRoute="/learn" />
        <NotFoundContainer size="sm" immediate>
          <h1>Post not found</h1>
          <p>The post you&apos;re looking for doesn&apos;t exist or has been removed.</p>
        </NotFoundContainer>
      </BlogView>
    );
  }

  // Gated content - user doesn't have access to this tier
  if (post.hasAccess === false) {
    const tierLabel =
      post.requiredTier === "tier2"
        ? "Super Legend II"
        : post.requiredTier === "tier1"
          ? "Super Legend"
          : "members";
    return (
      <BlogView>
        <SimpleNavbar backRoute="/learn" />
        <GatedContainer immediate stagger={70} size="sm">
          <GatedIcon aria-hidden>
            <Lock strokeWidth={1.5} />
          </GatedIcon>
          <GatedTitle>{post.title}</GatedTitle>
          <GatedDescription>{post.description}</GatedDescription>
          <GatedMessage>
            This content is exclusive to <strong>{tierLabel}</strong> supporters.
          </GatedMessage>
          <div>
            <Button variant="primary" href="/support">
              become a super legend
            </Button>
          </div>
        </GatedContainer>
      </BlogView>
    );
  }

  return (
    <UserPopoutProvider>
      <link rel="stylesheet" precedence="default" href={ARTICLE_FONTS_URL} />
      <CircleIndicator onComplete={() => setCompleted(true)} />
      <PostBody
        post={post}
        contentHtml={contentHtml}
        similarArticles={similarArticles}
        enableTitleAnimation={enableTitleAnimation}
        hasDuplicateTitle={hasDuplicateTitle}
        hasDuplicateDescription={hasDuplicateDescription}
      />
      {/* UserPopout rendered at root level for portal positioning */}
      <UserPopout />
    </UserPopoutProvider>
  );
}

interface SimilarArticle {
  id: number;
  slug: string;
  title: string;
  description: string;
  contentType: string;
  coverImage?: string | null;
  labels: unknown;
  difficulty?: "beginner" | "intermediate" | "advanced" | null;
  readTimeMins?: number | null;
  viewCount: number | null;
  publishedAt?: Date | null;
  author?: { displayName: string | null; avatarUrl?: string | null } | null;
}

function PostBody({
  post,
  contentHtml,
  similarArticles,
  enableTitleAnimation: titleAnimationWanted,
  hasDuplicateTitle,
  hasDuplicateDescription,
}: {
  post: PostData;
  contentHtml: string | null;
  similarArticles?: SimilarArticle[];
  enableTitleAnimation: boolean;
  hasDuplicateTitle: boolean;
  hasDuplicateDescription: boolean;
}) {
  // The scroll-linked hero morph is motion: off under prefers-reduced-motion
  const enableTitleAnimation = titleAnimationWanted && !useReducedMotion();
  const postLabels = (post.labels ?? []) as string[];
  const creationDate = post.publishedAt ? new Date(post.publishedAt) : new Date();
  const isOpinion = post.contentType === "opinion";
  const isLongForm = post.contentType === "article" || isOpinion;

  // Auth state
  const { isSignedIn, user } = useUser();

  // React Query client for invalidation
  const queryClient = useQueryClient();

  // Refs for measuring positions
  const heroContainerRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const thanksSectionRef = useRef<HTMLDivElement>(null);

  // Highlights state
  const [highlightModalOpen, setHighlightModalOpen] = useState(false);
  const [newHighlightIds, setNewHighlightIds] = useState<Set<string>>(new Set());
  const [isHighlighting, setIsHighlighting] = useState(false);

  // Toolbar state
  const [tocHeadings, setTocHeadings] = useState<TOCItem[]>([]);
  const [activeHeading, setActiveHeading] = useState<string>("");
  const [reportModalOpen, setReportModalOpen] = useState(false);
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [creditsModalOpen, setCreditsModalOpen] = useState(false);
  const commentSectionRef = useRef<HTMLDivElement>(null);

  // Mobile TOC bar state
  const [tocCollapsed, setTocCollapsed] = useState(false);
  const readProgressRef = useRef(0);
  const progressRingRef = useRef<SVGCircleElement>(null);
  const [mobileBarVisible, setMobileBarVisible] = useState(false);
  const mobileBarVisibleRef = useRef(false);

  // Track scroll progress and mobile bar visibility
  // Uses refs + direct DOM updates to avoid re-rendering the entire component on every scroll
  useEffect(() => {
    const handleScroll = () => {
      // Calculate read progress based on how far we've scrolled through the content
      if (contentRef.current && thanksSectionRef.current) {
        const contentTop = contentRef.current.getBoundingClientRect().top + window.scrollY;
        const thanksTop = thanksSectionRef.current.getBoundingClientRect().top + window.scrollY;
        const scrollY = window.scrollY;
        const viewportHeight = window.innerHeight;

        // Progress from content start to thanks section
        const contentHeight = thanksTop - contentTop;
        const scrollProgress = scrollY - contentTop + viewportHeight * 0.3;
        const progress = Math.max(0, Math.min(100, (scrollProgress / contentHeight) * 100));
        readProgressRef.current = progress;

        // Update progress ring directly via DOM to avoid re-render
        if (progressRingRef.current) {
          const r = progressRingRef.current.r.baseVal.value;
          const circumference = r * 2 * Math.PI;
          const offset = circumference - (progress / 100) * circumference;
          progressRingRef.current.style.strokeDashoffset = String(offset);
        }
      }

      // Show mobile bar when hero is out of view AND we haven't reached thanks section
      // Only update state when value actually changes to avoid unnecessary re-renders
      if (heroContainerRef.current && thanksSectionRef.current) {
        const heroRect = heroContainerRef.current.getBoundingClientRect();
        const thanksRect = thanksSectionRef.current.getBoundingClientRect();
        const heroOutOfView = heroRect.bottom < 0;
        const thanksReached = thanksRect.top <= window.innerHeight - 100;
        const visible = heroOutOfView && !thanksReached;
        if (visible !== mobileBarVisibleRef.current) {
          mobileBarVisibleRef.current = visible;
          setMobileBarVisible(visible);
        }
      }
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll(); // Initial call

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Comment input state
  const [pendingComment, setPendingComment] = useState<{
    anchor: TextAnchor;
    position: { top: number; left: number };
    selectedText: string;
  } | null>(null);
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);

  // Get current user for highlight ownership checks (only when signed in)
  const { data: currentUser } = useRQ({
    queryKey: ["me"],
    queryFn: () => getMe(),
    enabled: !!isSignedIn,
    staleTime: 60_000,
  });

  // Highlight queries
  const { data: highlights } = useRQ({
    queryKey: ["highlights", post.id],
    queryFn: () => getHighlightsForPostAction(post.id),
    staleTime: 10_000,
  });

  const { data: highlightCounts } = useRQ({
    queryKey: ["highlight-counts", post.id],
    queryFn: () => getHighlightCountsForPost(post.id),
    staleTime: 10_000,
  });

  const { data: highlightsWithDetails } = useRQ({
    queryKey: ["highlights-details", post.id],
    queryFn: () => getHighlightsWithDetailsForPost(post.id),
    staleTime: 10_000,
  });

  // Reactions query - for showing in modal
  const { data: highlightReactions } = useRQ({
    queryKey: ["highlight-reactions", post.id],
    queryFn: () => getHighlightReactionsForPost(post.id),
    staleTime: 10_000,
  });

  // Comment counts for highlights
  const { data: highlightCommentCounts } = useRQ({
    queryKey: ["highlight-comment-counts", post.id],
    queryFn: () => getHighlightCommentCountsForPost(post.id),
    staleTime: 10_000,
  });

  // State for viewing comments on a highlight
  const [activeHighlightId, setActiveHighlightId] = useState<string | null>(null);
  const [activeHighlightElement, setActiveHighlightElement] = useState<Element | null>(null);
  const [activeHighlightRect, setActiveHighlightRect] = useState<DOMRect | null>(null);

  // Keep bubble position synced with element during scroll
  useEffect(() => {
    if (!activeHighlightElement) {
      setActiveHighlightRect(null);
      return;
    }

    // Initial position
    setActiveHighlightRect(activeHighlightElement.getBoundingClientRect());

    // Update on scroll/resize using passive listener + RAF
    let rafId: number;
    const updatePosition = () => {
      cancelAnimationFrame(rafId);
      rafId = requestAnimationFrame(() => {
        if (activeHighlightElement) {
          setActiveHighlightRect(activeHighlightElement.getBoundingClientRect());
        }
      });
    };

    window.addEventListener("scroll", updatePosition, { passive: true });
    window.addEventListener("resize", updatePosition, { passive: true });

    return () => {
      window.removeEventListener("scroll", updatePosition);
      window.removeEventListener("resize", updatePosition);
      cancelAnimationFrame(rafId);
    };
  }, [activeHighlightElement]);

  // Query comments for active highlight
  const { data: activeHighlightComments } = useRQ({
    queryKey: ["highlight-comments", activeHighlightId],
    queryFn: () => getCommentsForHighlight(Number(activeHighlightId)),
    enabled: !!activeHighlightId,
    staleTime: 5_000,
  });

  // Get highlighted text for the active highlight (with user details)
  const activeHighlight = highlightsWithDetails?.highlights?.find(
    (h) => String(h.id) === activeHighlightId,
  );

  // Invalidate all highlight-related queries
  const invalidateHighlights = useCallback(() => {
    queryClient.invalidateQueries({ queryKey: ["highlights", post.id] });
    queryClient.invalidateQueries({ queryKey: ["highlight-counts", post.id] });
    queryClient.invalidateQueries({ queryKey: ["highlights-details", post.id] });
    queryClient.invalidateQueries({ queryKey: ["highlight-reactions", post.id] });
    queryClient.invalidateQueries({ queryKey: ["highlight-comment-counts", post.id] });
  }, [queryClient, post.id]);

  // Text selection hook
  // TODO: Highlights disabled — interfering with text selection
  const selection = { isActive: false, rect: null, anchor: null, clear: () => {} } as ReturnType<typeof useTextSelection>;

  // Handle creating a highlight
  const handleHighlight = useCallback(
    async (anchor: TextAnchor) => {
      if (!isSignedIn) return;
      setIsHighlighting(true);
      try {
        const result = await createHighlight(
          post.id,
          anchor.highlightedText,
          anchor.prefix,
          anchor.suffix,
        );
        const newId = String(result!.id);
        // Mark as new for animation
        setNewHighlightIds((prev) => new Set([...prev, newId]));
        // Clear after animation
        setTimeout(() => {
          setNewHighlightIds((prev) => {
            const next = new Set(prev);
            next.delete(newId);
            return next;
          });
        }, 1000);
        invalidateHighlights();
        selection.clearSelection();
      } catch (error) {
        console.error("Failed to create highlight:", error);
      } finally {
        setIsHighlighting(false);
      }
    },
    [isSignedIn, post.id, selection, invalidateHighlights],
  );

  // Handle comment button click - shows comment input
  const handleComment = useCallback(
    (anchor: TextAnchor) => {
      if (!isSignedIn) return;

      // Use selection.rect if available, otherwise calculate from anchor text position
      const scrollY = window.scrollY;
      let position: { top: number; left: number };

      if (selection.rect) {
        position = {
          top: selection.rect.bottom + scrollY + 12,
          left: selection.rect.left + selection.rect.width / 2,
        };
      } else {
        // Fallback: center of viewport
        position = {
          top: scrollY + window.innerHeight / 3,
          left: window.innerWidth / 2,
        };
      }

      setPendingComment({
        anchor,
        position,
        selectedText: anchor.highlightedText,
      });

      // Clear the text selection so toolbar hides
      selection.clearSelection();
    },
    [isSignedIn, selection],
  );

  // Handle comment submission - creates highlight + comment
  const handleCommentSubmit = useCallback(
    async (content: string) => {
      if (!pendingComment || !isSignedIn) return;

      setIsSubmittingComment(true);
      try {
        // First create the highlight
        const result = await createHighlight(
          post.id,
          pendingComment.anchor.highlightedText,
          pendingComment.anchor.prefix,
          pendingComment.anchor.suffix,
        );

        const newId = String(result!.id);

        // Then create the comment on that highlight
        await createContentComment(result!.id, content);

        // Mark as new for animation
        setNewHighlightIds((prev) => new Set([...prev, newId]));
        setTimeout(() => {
          setNewHighlightIds((prev) => {
            const next = new Set(prev);
            next.delete(newId);
            return next;
          });
        }, 1000);

        invalidateHighlights();

        // Close the comment input
        setPendingComment(null);
      } catch (error) {
        console.error("Failed to create comment:", error);
      } finally {
        setIsSubmittingComment(false);
      }
    },
    [pendingComment, isSignedIn, post.id, invalidateHighlights],
  );

  // Handle canceling comment
  const handleCommentCancel = useCallback(() => {
    setPendingComment(null);
  }, []);

  // Handle deleting a highlight
  const handleDeleteHighlight = useCallback(
    async (highlightId: string) => {
      if (!isSignedIn) return;
      await deleteHighlight(Number(highlightId));
      invalidateHighlights();
    },
    [isSignedIn, invalidateHighlights],
  );

  // Handle reaction on highlight - creates reaction-only anchor then adds reaction
  const handleReact = useCallback(
    async (anchor: TextAnchor, type: string) => {
      if (!isSignedIn) return;

      try {
        // Create a reaction-only anchor (no visible highlight mark)
        const result = await createHighlight(
          post.id,
          anchor.highlightedText,
          anchor.prefix,
          anchor.suffix,
          true, // isReactionOnly
        );

        // Then add the reaction
        await reactToHighlight(
          result!.id,
          type as "fire" | "heart" | "plus1" | "eyes" | "question",
        );

        invalidateHighlights();
        selection.clearSelection();
      } catch (error) {
        console.error("Failed to create reaction:", error);
      }
    },
    [isSignedIn, post.id, selection, invalidateHighlights],
  );

  // Scroll to highlight - find the text in content and scroll to it
  const scrollToHighlight = useCallback(
    (highlightId: string) => {
      // Small delay to allow modal to close and body overflow to reset
      setTimeout(() => {
        // First try to find the highlight mark overlay
        const mark = document.querySelector(`[data-highlight-id="${highlightId}"]`);
        if (mark) {
          // Get the mark's position relative to the viewport
          const markRect = mark.getBoundingClientRect();
          const scrollTarget = window.scrollY + markRect.top - window.innerHeight / 2;

          // Scroll to center the highlight in the viewport
          window.scrollTo({
            top: Math.max(0, scrollTarget),
            behavior: scrollBehavior(),
          });

          // Flash the highlight to make it more visible
          mark.classList.add("highlight-flash");
          setTimeout(() => mark.classList.remove("highlight-flash"), 2000);
          return;
        }

        // Fallback: find by searching in the content using the highlight data
        const mappedH = mappedHighlights?.find((h) => h.id === highlightId);
        if (mappedH && contentRef.current) {
          const container = contentRef.current;
          const fullText = container.textContent || "";
          const index = fullText.indexOf(mappedH.highlightedText);

          if (index !== -1) {
            // Find the text node containing this text
            const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, null);
            let currentPos = 0;
            let node: Text | null;

            while ((node = walker.nextNode() as Text | null)) {
              const nodeLength = node.textContent?.length || 0;
              if (currentPos + nodeLength > index) {
                // Found the node, scroll to its parent element
                const parentEl = node.parentElement;
                if (parentEl) {
                  parentEl.scrollIntoView({ behavior: scrollBehavior(), block: "center" });
                }
                break;
              }
              currentPos += nodeLength;
            }
          }
        }
      }, 150);
    },
    [highlights],
  );

  // Handle clicking on a highlight to view/add comments
  const handleHighlightClick = useCallback((highlightId: string) => {
    // Find the highlight element to position the bubble
    const marks = document.querySelectorAll(`[data-highlight-ids*="${highlightId}"]`);
    if (marks.length > 0) {
      setActiveHighlightId(highlightId);
      setActiveHighlightElement(marks[0]); // Store element, rect is computed by scroll effect
    } else {
      // Fallback if no mark found
      setActiveHighlightId(highlightId);
      setActiveHighlightElement(null);
    }
  }, []);

  // Handle submitting a comment on an existing highlight
  const handleInlineCommentSubmit = useCallback(
    async (content: string) => {
      if (!activeHighlightId || !isSignedIn) return;

      try {
        await createContentComment(Number(activeHighlightId), content);
        invalidateHighlights();
        queryClient.invalidateQueries({ queryKey: ["highlight-comments", activeHighlightId] });
      } catch (error) {
        console.error("Failed to add comment:", error);
        alert(`Failed to add comment: ${error instanceof Error ? error.message : "Unknown error"}`);
      }
    },
    [activeHighlightId, isSignedIn, invalidateHighlights, queryClient],
  );

  // Close inline comment bubble
  const handleCloseInlineComment = useCallback(() => {
    setActiveHighlightId(null);
    setActiveHighlightElement(null);
  }, []);

  // Track scroll and create smooth spring-based progress
  const { scrollY } = useScroll();

  // Calculate transition trigger point (when hero is ~80% scrolled past)
  const [triggerPoint, setTriggerPoint] = useState(300);
  const [transitionRange, setTransitionRange] = useState(150);

  useEffect(() => {
    // Skip measurements if animation is disabled
    if (!enableTitleAnimation) return;

    const updateMeasurements = () => {
      if (heroContainerRef.current) {
        const heroRect = heroContainerRef.current.getBoundingClientRect();
        const heroBottom = heroRect.bottom + window.scrollY;
        const isMobile = window.innerWidth < 768;

        // On mobile or small viewports, require more scroll before fading
        // This prevents the title from being in a half-faded state when close to top
        const viewportThreshold = isMobile ? 0.35 : 0.5;
        const calculatedTrigger = heroBottom - window.innerHeight * viewportThreshold;

        // Ensure minimum trigger point so we don't fade too early when hero is near viewport top
        const minTrigger = isMobile ? 150 : 100;
        setTriggerPoint(Math.max(calculatedTrigger, minTrigger));

        // Shorter transition range for more decisive fade (less time in half-state)
        setTransitionRange(isMobile ? 40 : 50);
      }
    };

    updateMeasurements();
    window.addEventListener("resize", updateMeasurements);
    const timeout = setTimeout(updateMeasurements, 100);
    return () => {
      window.removeEventListener("resize", updateMeasurements);
      clearTimeout(timeout);
    };
  }, [enableTitleAnimation]);

  // Smooth progress from 0 to 1 based on scroll
  const rawProgress = useTransform(scrollY, [triggerPoint, triggerPoint + transitionRange], [0, 1]);

  // Apply spring physics for iOS-like smoothness
  const progress = useSpring(rawProgress, {
    stiffness: 400,
    damping: 40,
    mass: 0.8,
  });

  // Opacity transitions - hero fades out, content fades in
  // When animation is disabled, hero stays visible (1) and content title is hidden (0)
  const heroTitleOpacityAnimated = useTransform(progress, [0, 0.25], [1, 0]);
  const contentTitleOpacityAnimated = useTransform(progress, [0.15, 0.35], [0, 1]);
  const heroTitleOpacity = enableTitleAnimation ? heroTitleOpacityAnimated : 1;
  const contentTitleOpacity = enableTitleAnimation ? contentTitleOpacityAnimated : 0;

  // Scale for a subtle zoom effect
  // When animation is disabled, use static scale of 1
  const heroScaleAnimated = useTransform(progress, [0, 1], [1, 0.95]);
  const contentScaleAnimated = useTransform(progress, [0, 1], [1.02, 1]);
  const heroScale = enableTitleAnimation ? heroScaleAnimated : 1;
  const contentScale = enableTitleAnimation ? contentScaleAnimated : 1;

  // Hero extends down to fill gap at top, shrinks as you scroll
  // This uses direct scroll position, not the title fade progress
  // On mobile, use more padding to fill the gap between navbar and content
  const [isMobile, setIsMobile] = useState(false);
  useEffect(() => {
    const checkMobile = () => setIsMobile(window.innerWidth < 768);
    checkMobile();
    window.addEventListener("resize", checkMobile);
    return () => window.removeEventListener("resize", checkMobile);
  }, []);
  const rawHeroExtraPadding = useTransform(scrollY, [0, 200], [isMobile ? 100 : 70, 24]);
  const heroExtraPaddingAnimated = useSpring(rawHeroExtraPadding, { stiffness: 300, damping: 30 });
  // Content pulls up to meet the hero (reduces visual gap)
  const rawContentPullUp = useTransform(scrollY, [0, 200], [-50, 0]);
  const contentPullUpAnimated = useSpring(rawContentPullUp, { stiffness: 300, damping: 30 });

  // When animation is disabled, use static values
  const heroExtraPadding = enableTitleAnimation ? heroExtraPaddingAnimated : isMobile ? 100 : 70;
  const contentPullUp = enableTitleAnimation ? contentPullUpAnimated : 0;

  // Map highlights for overlay (Drizzle shape -> component expected shape)
  const mappedHighlights = highlights?.map((h) => ({
    id: String(h.id),
    highlightedText: h.highlightedText,
    prefix: h.prefix,
    suffix: h.suffix,
    userId: String(h.userId),
    isReactionOnly: h.isReactionOnly,
    user: h.user
      ? {
          id: String(h.user.id),
          displayName: h.user.displayName ?? "",
          avatarUrl: avatarFor(h.user) ?? undefined,
        }
      : null,
  }));

  // Map highlights for modal (byUser groups)
  const mappedByUser = highlightsWithDetails?.byUser?.map((group) => ({
    user: {
      id: String(group.user.id),
      displayName: group.user.displayName ?? "",
      username: group.user.username ?? undefined,
      avatarUrl: avatarFor(group.user) ?? undefined,
    },
    highlights: group.highlights.map((h) => ({
      id: String(h.id),
      highlightedText: h.highlightedText,
      prefix: h.prefix,
      suffix: h.suffix,
      createdAt: new Date(h.createdAt).getTime(),
      user: h.user
        ? {
            id: String(h.user.id),
            displayName: h.user.displayName ?? "",
            username: h.user.username ?? undefined,
            avatarUrl: avatarFor(h.user) ?? undefined,
          }
        : null,
    })),
  }));

  // Map comments for inline bubble
  const mappedComments = activeHighlightComments?.map((c) => ({
    id: String(c.id),
    content: c.content,
    createdAt: new Date(c.createdAt).getTime(),
    isEdited: c.isEdited,
    author: c.author
      ? {
          id: String(c.author.id),
          displayName: c.author.displayName ?? "",
          username: c.author.username ?? undefined,
          avatarUrl: avatarFor(c.author) ?? undefined,
          tier: c.author.tier ?? "",
          isCreator: c.author.isCreator ?? false,
        }
      : null,
  }));

  // Map highlight reactions keys from numeric IDs to string IDs
  const mappedHighlightReactions = highlightReactions ?? {};

  // Map highlight comment counts keys
  const mappedHighlightCommentCounts = highlightCommentCounts ?? {};

  return (
    <BlogView data-content-type={isOpinion ? "opinion" : undefined}>
      <BlogStyle />
      {isOpinion && <OpinionBlogStyle />}
      {!isOpinion && <ReadingFocusOverlay />}
      <SimpleNavbar backRoute="/learn" />

      {/* Table of Contents - only for long-form content */}
      {isLongForm && (
        <>
          <TableOfContents
            heroRef={heroContainerRef}
            thanksSectionRef={thanksSectionRef}
            contentRef={contentRef}
            isCollapsed={tocCollapsed}
            onCollapseChange={setTocCollapsed}
            onHeadingsChange={setTocHeadings}
            onActiveHeadingChange={setActiveHeading}
          />
          <FloatingToolbar
            postId={post.id}
            postSlug={post.slug}
            postTitle={post.title}
            headings={tocHeadings}
            activeHeading={activeHeading}
            highlightCount={0}
            onOpenHighlights={() => {}}
            heroRef={heroContainerRef}
            thanksSectionRef={thanksSectionRef}
            commentSectionRef={commentSectionRef}
          />
          <MobileTOCBar
            articleTitle={post.title}
            headings={tocHeadings}
            activeHeading={activeHeading}
            readProgress={readProgressRef.current}
            progressRingRef={progressRingRef}
            isVisible={mobileBarVisible && tocHeadings.length > 0}
            onHeadingClick={(id) => {
              const element = document.getElementById(id);
              if (element) {
                // Use larger offset for mobile TOC bar height (~90px) + some padding
                const offset = 110;
                const elementPosition = element.getBoundingClientRect().top + window.scrollY;
                window.scrollTo({ top: elementPosition - offset, behavior: "instant" });
              }
            }}
            toolbarContent={
              <MobileToolbarContent
                postId={post.id}
                postSlug={post.slug}
                postTitle={post.title}
                headings={tocHeadings}
                activeHeading={activeHeading}
                highlightCount={0}
                onOpenHighlights={() => {}}
                onClose={() => {}}
                commentSectionRef={commentSectionRef}
                thanksSectionRef={thanksSectionRef}
              />
            }
          />
        </>
      )}

      {isOpinion ? (
        <OpinionHeroContainer ref={heroContainerRef}>
          <Annotation immediate rotate={-4}>
            opinion
          </Annotation>
          <MastheadBlock size="sm" immediate delay={MASTHEAD_MS.title / 2} blur={false}>
            <OpinionDivider />
          </MastheadBlock>
          <MastheadBlock immediate delay={MASTHEAD_MS.title} blur={false}>
            <OpinionTitle>{post.title}</OpinionTitle>
          </MastheadBlock>
          <MastheadBlock immediate delay={MASTHEAD_MS.lede}>
            <OpinionDate>
              {creationDate.toLocaleDateString("en-US", {
                year: "numeric",
                month: "long",
                day: "numeric",
              })}
            </OpinionDate>
            {post.author && (
              <OpinionAuthor>
                {avatarFor(post.author) && (
                  <OpinionAuthorAvatar
                    src={avatarFor(post.author) ?? undefined}
                    alt={post.author.displayName ?? "Author"}
                  />
                )}
                By {post.author.displayName ?? "Nevulo"}
              </OpinionAuthor>
            )}
          </MastheadBlock>
          <MastheadBlock size="sm" immediate delay={MASTHEAD_MS.actions} blur={false}>
            <OpinionHeroActions className="opinion-actions">
              <ReactionBar postId={post.id} variant="hero" />
              <OpinionActionButton
                onClick={() => setShareModalOpen(true)}
                title="Share"
                aria-label="Share"
              >
                <Share2 size={18} aria-hidden />
              </OpinionActionButton>
              <OpinionActionButton
                onClick={() => setCreditsModalOpen(true)}
                title="Credits"
                aria-label="Credits"
              >
                <FileText size={18} aria-hidden />
              </OpinionActionButton>
            </OpinionHeroActions>
          </MastheadBlock>
        </OpinionHeroContainer>
      ) : (
        <PostHeroImg
          coverAuthor={post.coverAuthor}
          coverAuthorUrl={post.coverAuthorUrl}
          src={post.coverImage || ""}
          gradientIntensity={post.coverGradientIntensity}
          style={{ paddingBottom: heroExtraPadding }}
        >
          <ArticleHeader ref={heroContainerRef}>
            <FadeUp size="sm" immediate>
              <PostSubheader>
                <p>
                  Published on{" "}
                  {creationDate.toLocaleDateString("en-US", {
                    year: "numeric",
                    month: "2-digit",
                    day: "2-digit",
                  })}{" "}
                  by{" "}
                  <AuthorList>
                    {post.author?.id ? (
                      <AuthorTrigger userId={post.author.id}>
                        {avatarFor(post.author) ? (
                          <AuthorAvatarInline
                            src={avatarFor(post.author) ?? undefined}
                            alt={post.author.displayName ?? "Author"}
                          />
                        ) : (
                          <Avatar width="18" height="18" />
                        )}
                        <strong>{post.author.displayName ?? "Unknown"}</strong>
                      </AuthorTrigger>
                    ) : (
                      <AuthorChip>
                        <Avatar width="18" height="18" />
                        <strong>Nevulo</strong>
                      </AuthorChip>
                    )}
                  </AuthorList>
                </p>
              </PostSubheader>
            </FadeUp>

            {/* Hero Title - fades based on scroll if there's duplicate content.
                The entrance sits on a parent, so the scroll-linked style keeps
                the element itself */}
            <FadeUp immediate delay={MASTHEAD_MS.title} blur={false}>
              <HeroTitleWrapper
                style={{
                  opacity: hasDuplicateTitle ? heroTitleOpacity : 1,
                  scale: hasDuplicateTitle ? heroScale : 1,
                }}
              >
                <h1>{post.title}</h1>
              </HeroTitleWrapper>
            </FadeUp>
            {/* Hero Description - only fades if description also matches */}
            <FadeUp immediate delay={MASTHEAD_MS.lede}>
              <HeroDescriptionWrapper
                style={{
                  opacity: hasDuplicateDescription ? heroTitleOpacity : 1,
                }}
              >
                <h3>{post.description}</h3>
              </HeroDescriptionWrapper>
            </FadeUp>

            <FadeUp size="sm" immediate delay={MASTHEAD_MS.actions} blur={false}>
              <HeroBottomSection>
                {postLabels.length ? (
                  <Labels>
                    {postLabels
                      .map((labelText) => labelText.replace(/-/g, " "))
                      .slice(0, 3)
                      .map((label) => (
                        <Label key={label}>{label}</Label>
                      ))}
                  </Labels>
                ) : null}

                {/* Reactions */}
                <HeroActionsRow>
                  <ReactionBar postId={post.id} variant="hero" />
                </HeroActionsRow>

                <IconContainer direction="row">
                  <HeroActionButton
                    onClick={() => setShareModalOpen(true)}
                    title="Share this article"
                    aria-label="Share this article"
                  >
                    <Share2 aria-hidden />
                  </HeroActionButton>
                  <HeroActionButton
                    onClick={() => setCreditsModalOpen(true)}
                    title="View credits"
                    aria-label="View credits"
                  >
                    <FileText aria-hidden />
                  </HeroActionButton>
                  {post.mediumUrl && (
                    <IconLink
                      icon={faMedium}
                      target="_blank"
                      href={post.mediumUrl}
                      width="24"
                      height="24"
                    />
                  )}
                  {post.hashnodeUrl && (
                    <IconLink
                      icon={faHashnode}
                      target="_blank"
                      href={post.hashnodeUrl}
                      width="24"
                      height="24"
                    />
                  )}
                  {post.devToUrl && (
                    <IconLink
                      icon={faDev}
                      target="_blank"
                      href={post.devToUrl}
                      width="24"
                      height="24"
                    />
                  )}
                </IconContainer>
              </HeroBottomSection>
            </FadeUp>
          </ArticleHeader>
        </PostHeroImg>
      )}

      {/* Video embed for video posts */}
      {post.contentType === "video" && post.youtubeId && (
        <VideoContainer variant="lift" immediate delay={MASTHEAD_MS.firstBlock}>
          <VideoWrapper>
            <iframe
              src={`https://www.youtube.com/embed/${post.youtubeId}`}
              title={post.title}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </VideoWrapper>
        </VideoContainer>
      )}

      <PostContainer style={{ marginTop: contentPullUp }}>
        {/* Content title - fades in as hero title fades out */}
        {hasDuplicateTitle && enableTitleAnimation && (
          <ContentTitleWrapper
            style={{
              opacity: contentTitleOpacity,
              scale: contentScale,
            }}
          >
            <ContentTitle>{post.title}</ContentTitle>
            {/* Only show description here if it also matches */}
            {hasDuplicateDescription && <ContentDescription>{post.description}</ContentDescription>}
          </ContentTitleWrapper>
        )}

        <HighlightableContent ref={contentRef}>
          <ArticleContent contentHtml={contentHtml} fallbackBody={post.body} />
        </HighlightableContent>
      </PostContainer>

      {/* Selection toolbar disabled — highlights temporarily off */}

      {/* Comment input disabled — highlights temporarily off */}

      {/* Inline comment bubble disabled — highlights temporarily off */}

      {/* Highlight modal disabled — highlights temporarily off */}

      {isLongForm && (
        <InfoBanner size="sm">
          <InfoLabel>info</InfoLabel>
          <InfoText>
            Nevulo articles will always be ad-free, thanks to supporters and{" "}
            <SuperLegendText>Super Legends</SuperLegendText>. If you enjoy this work, you can become
            a supporter today and get benefits.{" "}
            <TextLink href="/support" variant="prose">
              Learn more
            </TextLink>
          </InfoText>
        </InfoBanner>
      )}

      {isLongForm && (
        <ThanksSection ref={thanksSectionRef}>
          <Divider />
          <ThanksBody size="sm" stagger={70}>
            <ThanksTitle>thanks for reading</ThanksTitle>
            <ThanksSubtitle>
              If you found this helpful, share it with others or leave a reaction above.
            </ThanksSubtitle>

            <ShareLinks>
              <Button
                variant="ghost"
                size="sm"
                icon={<Share2 aria-hidden />}
                onClick={() => setShareModalOpen(true)}
              >
                share this article
              </Button>
              {post.mediumUrl && (
                <Button
                  variant="ghost"
                  size="sm"
                  href={post.mediumUrl}
                  external
                  rel="noopener noreferrer"
                  icon={<FontAwesomeIcon icon={faMedium} />}
                >
                  view on medium
                </Button>
              )}
              {post.hashnodeUrl && (
                <Button
                  variant="ghost"
                  size="sm"
                  href={post.hashnodeUrl}
                  external
                  rel="noopener noreferrer"
                  icon={<FontAwesomeIcon icon={faHashnode} />}
                >
                  view on hashnode
                </Button>
              )}
              {post.devToUrl && (
                <Button
                  variant="ghost"
                  size="sm"
                  href={post.devToUrl}
                  external
                  rel="noopener noreferrer"
                  icon={<FontAwesomeIcon icon={faDev} />}
                >
                  view on dev.to
                </Button>
              )}
            </ShareLinks>
            <div>
              <ReportLink type="button" onClick={() => setReportModalOpen(true)}>
                report an issue
              </ReportLink>
            </div>
          </ThanksBody>
        </ThanksSection>
      )}

      {/* Recommended Articles */}
      {isLongForm && similarArticles && similarArticles.length > 0 && (
        <RecommendedSection>
          <FadeUp size="sm">
            <RecommendedTitle>recommended for you</RecommendedTitle>
          </FadeUp>
          <RecommendedGrid variant="lift" pattern="diagonal" columns="auto">
            {similarArticles.map((article) => (
              <BentoCard
                key={article.id}
                _id={article.id}
                slug={article.slug}
                title={article.title}
                description={article.description}
                contentType={article.contentType as "article" | "video" | "news" | "opinion"}
                coverImage={article.coverImage ?? undefined}
                labels={(article.labels ?? []) as string[]}
                difficulty={article.difficulty ?? undefined}
                readTimeMins={article.readTimeMins ?? undefined}
                bentoSize="medium"
                viewCount={article.viewCount ?? 0}
                publishedAt={article.publishedAt ? article.publishedAt.getTime() : undefined}
                author={
                  article.author
                    ? {
                        displayName: article.author.displayName ?? "",
                        avatarUrl: avatarFor(article.author) ?? undefined,
                      }
                    : undefined
                }
              />
            ))}
          </RecommendedGrid>
        </RecommendedSection>
      )}

      {/* Comments Section */}
      <CommentSectionWrapper ref={commentSectionRef}>
        <FadeUp size="sm" blur={false}>
          <CommentSection postId={post.id} />
        </FadeUp>
      </CommentSectionWrapper>

      <PageFooter />

      {/* Report Modal */}
      <ReportModal
        isOpen={reportModalOpen}
        onClose={() => setReportModalOpen(false)}
        postId={post.id}
        postTitle={post.title}
      />

      {/* Share Modal */}
      <ShareModal
        isOpen={shareModalOpen}
        onClose={() => setShareModalOpen(false)}
        postId={post.id}
        postSlug={post.slug}
        postTitle={post.title}
      />

      {/* Credits Modal */}
      <CreditsModal
        isOpen={creditsModalOpen}
        onClose={() => setCreditsModalOpen(false)}
        post={{
          title: post.title,
          content: post.body ?? "",
          author: post.author
            ? {
                _id: post.author.id,
                displayName: post.author.displayName ?? "",
                username: post.author.username ?? undefined,
                avatarUrl: avatarFor(post.author) ?? undefined,
              }
            : undefined,
          readTimeMins: post.readTimeMins ?? undefined,
          coverAuthor: post.coverAuthor ?? undefined,
          coverAuthorUrl: post.coverAuthorUrl ?? undefined,
          labels: postLabels,
          aiDisclosureStatus: post.aiDisclosureStatus as any,
          publishedAt: post.publishedAt ? post.publishedAt.getTime() : undefined,
          createdAt: post.createdAt ? post.createdAt.getTime() : undefined,
        }}
      />
    </BlogView>
  );
}

/* The standard masthead reads in the article face, like the body */
const ArticleHeader = styled(PostHeader)`
  --font-sans: ${ARTICLE_SANS};
`;

/* A masthead reveal step in the centred opinion masthead: it lays its
   children out exactly as the masthead column does */
const MastheadBlock = styled(FadeUp)`
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
`;

// Styled components for shared element transitions
const HeroTitleWrapper = styled(m.div)`
  will-change: opacity, transform;

  h1 {
    margin-top: 0;
    margin-bottom: 2px;
    font-size: clamp(28px, 5vw, 42px);
    /* the site's display face (Fraunces), like every other page title */
    font-family: var(--font-serif-display);
    font-variation-settings: var(--fr-title);
    font-weight: 520;
    letter-spacing: -0.02em;
    line-height: 1.2;
    max-width: 100%;
    width: 100%;
    color: var(--ink);
    text-wrap: balance;

    @media (min-width: 676px) {
      font-size: clamp(36px, 4.5vw, 52px);
    }

    @media (min-width: 1024px) {
      font-size: clamp(42px, 4vw, 58px);
      letter-spacing: -0.025em;
    }

    @media (min-width: 1400px) {
      font-size: clamp(48px, 3.5vw, 64px);
    }
  }
`;

const HeroDescriptionWrapper = styled(m.div)`
  will-change: opacity;

  h3 {
    font-size: 16px;
    color: var(--ink-muted);
    font-family: "Stack Sans Text", var(--font-sans);
    letter-spacing: 0px;
    font-weight: 400;
    margin-top: 0.2em;
    max-width: 100%;
  }
`;

const ContentTitleWrapper = styled(m.div)`
  will-change: opacity, transform;
  margin-bottom: 0.5em;
`;

const ContentTitle = styled.h1`
  margin-top: 0;
  letter-spacing: -1.25px;
  margin-bottom: 0.5em;
  font-size: 1.9em;
  color: var(--ink);

  @media (max-width: 768px) {
    font-size: 1.5em;
  }

  @media (max-width: 480px) {
    font-size: 1.35em;
  }
`;

const ContentDescription = styled.p`
  color: var(--ink-muted);
  line-height: 1.85;
  font-size: 1.1em;
  font-weight: 400;
  letter-spacing: 0.2px;
  margin: 0.5em 0 1.25em;
  font-family: var(--font-sans);

  @media (max-width: 768px) {
    font-size: 1em;
    line-height: 1.75;
  }

  @media (max-width: 480px) {
    font-size: 0.95em;
    line-height: 1.7;
  }
`;

// ---------------------------------------------------------------------------
// Opinion Hero Styled Components
// ---------------------------------------------------------------------------

/* No painted paper: the opinion masthead sits on the page (and its lava) and
   keeps its newspaper voice through type alone */
const OpinionHeroContainer = styled.div`
  --font-sans: ${ARTICLE_SANS};
  width: 100vw;
  margin-left: calc(50% - 50vw);
  margin-right: calc(50% - 50vw);
  margin-top: 1rem;
  margin-bottom: 12px;
  border-bottom: 1px solid var(--hairline);
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 64px clamp(24px, 8vw, 120px) 48px;

  @media (max-width: 675px) {
    padding: 48px 20px 36px;
  }
`;

const OpinionDivider = styled.hr`
  width: 48px;
  border: none;
  border-top: 2px solid var(--ink);
  margin: 20px auto 32px;
`;

const OpinionTitle = styled.h1`
  font-family: var(--font-serif);
  font-size: clamp(32px, 5vw, 56px);
  font-weight: 900;
  color: var(--ink);
  line-height: 1.1;
  letter-spacing: -0.5px;
  max-width: 800px;
  margin: 0 auto 24px;
  text-wrap: balance;

  @media (max-width: 675px) {
    font-size: clamp(28px, 7vw, 40px);
  }
`;

const OpinionDate = styled.span`
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--ink-faint);
  letter-spacing: 0.005em;
`;

const OpinionAuthor = styled.div`
  font-family: var(--font-sans);
  font-size: 15px;
  color: var(--ink);
  font-weight: 600;
  margin-top: 8px;
  display: flex;
  align-items: center;
  gap: 8px;
`;

const OpinionAuthorAvatar = styled.img`
  width: 24px;
  height: 24px;
  border-radius: 50%;
`;

const OpinionHeroActions = styled.div`
  margin-top: 28px;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
  justify-content: center;
`;

const OpinionActionButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  border: 1px solid var(--hairline-strong);
  background: transparent;
  color: var(--ink-muted);
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      border-color: color-mix(in srgb, var(--rose) 60%, transparent);
      color: var(--rose);
    }
  }

  &:active {
    transform: scale(0.97);
    transition-duration: var(--dur-press);
  }

  @media (prefers-reduced-motion: reduce) {
    &:active {
      transform: none;
    }
  }
`;

const AuthorAvatarInline = styled.img`
  width: 18px;
  height: 18px;
  border-radius: 50%;
  vertical-align: middle;
`;

const AuthorList = styled.span`
  display: inline-flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 0;
`;

const AuthorChip = styled.span`
  display: inline-flex;
  align-items: center;
  gap: 4px;

  strong {
    color: inherit;
  }
`;

const AuthorTrigger = styled(UserPopoutTrigger)`
  display: inline-flex;
  align-items: center;
  gap: 4px;
  margin-right: 4px;

  &:hover strong {
    text-decoration: underline;
  }
`;

const AuthorSeparator = styled.span`
  display: inline;
  position: relative;
  top: -2px;
  color: var(--ink-muted);
  margin: 0 2px;
`;

const NotFoundContainer = styled(FadeUp)`
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
  padding: clamp(48px, 9vh, 96px) 0;
  color: var(--ink);

  h1 {
    margin: 0 0 16px;
    font-family: var(--font-serif-display);
    font-style: italic;
    font-variation-settings: var(--fr-title);
    font-size: clamp(40px, 4vw + 20px, 72px);
    font-weight: 360;
    letter-spacing: -0.03em;
    line-height: 0.95;
    text-transform: lowercase;
  }

  p {
    margin: 0;
    max-width: 52ch;
    font-size: 17px;
    line-height: 1.65;
    color: var(--ink-muted);
  }
`;

const GatedContainer = styled(FadeUpGroup)`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: clamp(56px, 10vh, 96px) var(--gutter);
  max-width: 600px;
  margin: 0 auto;
`;

const GatedIcon = styled.div`
  display: flex;
  margin-bottom: 24px;
  color: var(--rose-fill);

  svg {
    width: 44px;
    height: 44px;
  }
`;

const GatedTitle = styled.h1`
  margin: 0 0 12px;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-title);
  font-size: clamp(34px, 2.4vw + 22px, 52px);
  font-weight: 380;
  letter-spacing: -0.02em;
  line-height: 1.02;
  color: var(--ink);
  text-wrap: balance;
`;

const GatedDescription = styled.p`
  font-size: 17px;
  color: var(--ink-muted);
  margin: 0 0 24px;
  line-height: 1.65;
`;

const GatedMessage = styled.p`
  font-size: 15px;
  color: var(--ink-muted);
  margin: 0 0 28px;
  line-height: 1.6;

  strong {
    color: var(--honey);
    font-weight: 600;
  }
`;

const VideoContainer = styled(FadeUp)`
  max-width: 1100px;
  margin: 0 auto 40px;
  padding: 0 24px;
`;

const VideoWrapper = styled.div`
  position: relative;
  padding-bottom: 56.25%; /* 16:9 */
  height: 0;
  overflow: hidden;
  border-radius: var(--r-lg);
  box-shadow: var(--surface-shadow);
  border: 1px solid var(--surface-border);

  iframe {
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    border: none;
  }
`;

const FallbackContent = styled.div`
  white-space: pre-wrap;
  font-family: var(--font-sans);
  color: var(--ink-muted);
  line-height: 1.8;
`;

const IconContainer = styled(Container).attrs({ direction: "row" })`
  margin: 1em 0 0 0;
  min-height: 36px; /* Reserve space to prevent CLS */

  * {
    margin-left: 6px;
    margin-right: 6px;
    height: 32px;
  }
`;

const HeroBottomSection = styled.div`
  min-height: 140px; /* Reserve space for labels + reactions + icons to prevent CLS */

  @media (max-width: 480px) {
    min-height: 160px;
  }
`;

const HeroActionsRow = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  margin-top: 16px;
  min-height: 48px; /* Reserve space to prevent CLS */
`;

// Memoized article content to prevent re-renders from scroll state changes
// causing images to reload
const ArticleContent = memo(function ArticleContent({
  contentHtml,
  fallbackBody,
}: {
  contentHtml: string | null;
  fallbackBody: string | null;
}) {
  if (contentHtml) {
    return <div className="article-content" dangerouslySetInnerHTML={{ __html: contentHtml }} />;
  }
  return <FallbackContent>{fallbackBody}</FallbackContent>;
});

const HighlightableContent = styled.div`
  position: relative;
  overflow: visible;
`;

// Scroll-aware reading focus overlay
function ReadingFocusOverlay() {
  const [showTopShadow, setShowTopShadow] = useState(false);

  useEffect(() => {
    const handleScroll = () => {
      setShowTopShadow(window.scrollY > 64);
    };

    window.addEventListener("scroll", handleScroll, { passive: true });
    handleScroll();

    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  return <ReadingFocusOverlayStyled $showTopShadow={showTopShadow} />;
}

const ReadingFocusOverlayStyled = styled.div<{ $showTopShadow: boolean }>`
  pointer-events: none;
  position: fixed;
  left: 0;
  right: 0;
  z-index: 10;

  &::before,
  &::after {
    content: '';
    position: fixed;
    left: 0;
    right: 0;
    height: 15vh;
    pointer-events: none;
  }

  /* Soft fades into the page colour at the viewport edges; opacity-only toggle */
  &::before {
    top: 0;
    background: linear-gradient(
      to bottom,
      var(--bg) 0%,
      color-mix(in srgb, var(--bg) 93%, transparent) 25%,
      color-mix(in srgb, var(--bg) 60%, transparent) 50%,
      color-mix(in srgb, var(--bg) 27%, transparent) 75%,
      transparent 100%
    );
    mask-image: linear-gradient(to bottom, black 0%, transparent 100%);
    -webkit-mask-image: linear-gradient(to bottom, black 0%, transparent 100%);
    opacity: ${(props) => (props.$showTopShadow ? 1 : 0)};
    transition: opacity var(--dur-micro) var(--ease-silk);

    /* Hide top gradient on mobile - the mobile TOC bar provides the visual boundary */
    @media (max-width: 1200px) {
      display: none;
    }
  }

  &::after {
    bottom: 0;
    height: 12vh;
    background: linear-gradient(
      to top,
      var(--bg) 0%,
      color-mix(in srgb, var(--bg) 80%, transparent) 30%,
      color-mix(in srgb, var(--bg) 40%, transparent) 60%,
      transparent 100%
    );
    mask-image: linear-gradient(to top, black 0%, transparent 100%);
    -webkit-mask-image: linear-gradient(to top, black 0%, transparent 100%);
  }
`;

const BlogStyle = createGlobalStyle`
  body {
    counter-reset: page-list-counter;
  }

  pre {
    font-size: 0.9em;
    margin: 1.5em 0;

    @media (max-width: 768px) {
      font-size: 0.85em;
    }

    @media (max-width: 480px) {
      font-size: 0.8em;
    }
  }

  h1, h2, h3, h4, h5, h6, p, span, li, ul {
    code {
      background: color-mix(in srgb, var(--lilac) 12%, transparent);
      padding: 0.15em 0.45em;
      border-radius: var(--r-xs);
      font-weight: 500;
      color: var(--ink);
      border: 1px solid color-mix(in srgb, var(--lilac) 22%, transparent);
      font-size: 0.9em;
    }
  }

  p, span, li, ul {
    code {
      font-size: 0.85em;
    }
  }

  a > code {
    text-decoration-thickness: 0.1em;
    color: var(--rose);
  }

  a {
    word-wrap: break-word;
    overflow-wrap: break-word;
  }

  blockquote {
    border-left: 2px solid var(--rose-fill);
    margin: 1.5em 0;
    padding: 0.5em 0 0.5em 1.5em;
    font-style: italic;
    font-size: 1em;
    color: var(--ink-muted);
    background: color-mix(in srgb, var(--rose-fill) 6%, transparent);
    border-radius: 0 var(--r-sm) var(--r-sm) 0;
  }

  /* Article content styles for server-rendered HTML */
  .article-content {
    p {
      color: var(--ink-muted);
      line-height: 1.85;
      font-size: 1.1em;
      font-weight: 400;
      letter-spacing: 0.2px;
      margin: 1.25em 0;
      font-family: var(--font-sans);

      @media (max-width: 768px) {
        font-size: 1em;
        line-height: 1.75;
      }

      @media (max-width: 480px) {
        font-size: 0.95em;
        line-height: 1.7;
      }
    }

    strong {
      color: var(--ink);
      line-height: 1.8;
      font-size: 1em;
      font-weight: 600;
      letter-spacing: 0.3px;
      font-family: var(--font-sans);
    }

    h1, h2, h3, h4 {
      color: var(--ink);
    }

    h1 {
      margin-top: 1.5em;
      font-family: var(--font-serif-display);
      font-variation-settings: var(--fr-title);
      letter-spacing: -0.02em;
      margin-bottom: 0.5em;
      font-size: 1.9em;

      strong, > span {
        font-family: inherit;
        font-size: inherit;
        letter-spacing: inherit;
        line-height: inherit;
        color: inherit;
        font-weight: inherit;
      }

      a {
        font-size: inherit !important;
        letter-spacing: inherit;
        word-break: break-word;
        overflow-wrap: break-word;
      }

      code { font-size: 0.85em; word-break: break-word; }

      @media (max-width: 768px) { font-size: 1.5em; }
      @media (max-width: 480px) { font-size: 1.35em; }
    }

    h2 {
      margin-top: 2em;
      margin-bottom: 0.75em;
      /* headings speak in the site's heading face, not the code face */
      font-family: var(--font-serif-display);
      font-variation-settings: var(--fr-sub);
      letter-spacing: -0.015em;
      font-size: 1.5em;
      font-weight: 600;

      + p { margin-top: 0.5em; }

      strong, > span {
        font-family: inherit;
        font-size: inherit;
        letter-spacing: inherit;
        line-height: inherit;
        color: inherit;
        font-weight: 700;
      }

      a {
        font-size: inherit !important;
        letter-spacing: inherit;
        word-break: break-word;
        overflow-wrap: break-word;
      }

      code { font-size: 0.85em; word-break: break-word; }

      @media (max-width: 768px) {
        font-size: 1.25em;
        letter-spacing: -0.75px;
      }

      @media (max-width: 480px) {
        font-size: 1.1em;
        letter-spacing: -0.5px;
      }
    }

    h3 {
      margin-top: 1.75em;
      margin-bottom: 0.5em;
      font-family: var(--font-serif-display);
      font-variation-settings: var(--fr-sub);
      letter-spacing: -0.012em;
      font-weight: 500;
      font-size: 1.25em;

      + p { margin-top: 0.5em; }

      strong, > span {
        font-family: inherit;
        font-size: inherit;
        letter-spacing: inherit;
        line-height: inherit;
        color: inherit;
        font-weight: 600;
      }

      a {
        font-size: inherit !important;
        letter-spacing: inherit;
        word-break: break-word;
        overflow-wrap: break-word;
      }

      code { font-size: 0.85em; word-break: break-word; }

      @media (max-width: 768px) {
        font-size: 1.1em;
        letter-spacing: -0.5px;
      }

      @media (max-width: 480px) {
        font-size: 1em;
        letter-spacing: -0.35px;
      }
    }

    h4 {
      margin-top: 1.5em;
      margin-bottom: 0.5em;
      font-family: var(--font-serif-display);
      font-variation-settings: var(--fr-sub);
      letter-spacing: -0.012em;
      font-weight: 500;
      font-size: 1.05em;

      + p { margin-top: 0.5em; }

      strong, > span {
        font-family: inherit;
        font-size: inherit;
        letter-spacing: inherit;
        line-height: inherit;
        color: inherit;
        font-weight: 600;
      }

      a {
        font-size: inherit !important;
        letter-spacing: inherit;
        word-break: break-word;
        overflow-wrap: break-word;
      }

      code { font-size: 0.85em; word-break: break-word; }

      @media (max-width: 768px) { font-size: 1em; }
      @media (max-width: 480px) { font-size: 0.95em; }
    }

    /* Prose links (spec §5.3): ink text, wavy rose underline that firms up on hover */
    a {
      color: var(--ink);
      font-weight: 500;
      text-decoration-line: underline;
      text-decoration-style: wavy;
      text-decoration-thickness: 1.5px;
      text-decoration-color: color-mix(in srgb, var(--rose-fill) 50%, transparent);
      text-underline-offset: 4px;
      cursor: pointer;
      transition: text-decoration-color var(--dur-micro) var(--ease-silk);

      &:hover { text-decoration-color: var(--rose-fill); }
    }

    img {
      max-width: 100%;
      height: auto;
      border-radius: var(--r-md);
      margin: 1.5em 0;
    }

    ul {
      color: var(--ink-muted);
      line-height: 1.75;
      font-size: 1em;
      margin: 0 0 1em 0;
      padding-left: 0;
      list-style: none;

      > li {
        position: relative;
        padding-left: 1.5em;
        margin-bottom: 0.5em;

        &::before {
          content: "•";
          position: absolute;
          left: 0;
          color: var(--rose-fill);
          font-weight: bold;
          font-size: 1.2em;
        }
      }
    }

    ol {
      color: var(--ink-muted);
      line-height: 1.75;
      font-size: 1em;
      margin: 1.5em 0;
      padding-left: 0;
      list-style: none;
      counter-reset: article-list-counter;

      > li {
        counter-increment: article-list-counter;
        position: relative;
        padding-left: 2.5em;
        margin-bottom: 1.5em;

        &::before {
          content: counter(article-list-counter);
          position: absolute;
          left: 0;
          top: 0;
          width: 1.6em;
          height: 1.6em;
          background: color-mix(in srgb, var(--rose-fill) 14%, transparent);
          border: 1px solid color-mix(in srgb, var(--rose) 40%, transparent);
          border-radius: 50%;
          font-size: 0.85em;
          font-weight: 600;
          color: var(--rose);
          font-family: var(--font-mono);
          text-align: center;
          line-height: 1.6em;
        }
      }
    }

    li {
      color: var(--ink-muted);
      font-size: 1em;
      line-height: 1.75;
      margin-bottom: 0.35em;

      h1, h2, h3, h4, h5, h6 {
        font-size: 1em;
        margin: 0.5em 0 0.25em 0;
        font-weight: 600;
      }

      p {
        font-size: 1em;
        margin: 0.25em 0;
      }
    }

    pre {
      background: color-mix(in srgb, var(--bg-raised) 90%, transparent);
      border: 1px solid var(--hairline);
      border-radius: var(--r-md);
      padding: 1.25em;
      overflow-x: auto;

      code {
        background: none;
        border: none;
        padding: 0;
        font-size: 0.9em;
        color: var(--ink);
      }
    }

    hr {
      border: none;
      border-top: 1px solid var(--hairline);
      margin: 2em 0;
    }

    table {
      width: 100%;
      border-collapse: collapse;
      margin: 1.5em 0;
      font-size: 0.95em;

      th, td {
        padding: 0.75em 1em;
        border: 1px solid var(--hairline);
        text-align: left;
      }

      th {
        background: color-mix(in srgb, var(--lilac) 10%, transparent);
        color: var(--ink);
        font-weight: 600;
      }

      tr:nth-child(even) {
        background: color-mix(in srgb, var(--ink) 3%, transparent);
      }
    }
  }
`;

// ---------------------------------------------------------------------------
// Opinion Body Global Styles — overrides BlogStyle for opinion articles
// ---------------------------------------------------------------------------

const OpinionBlogStyle = createGlobalStyle`
  /* Newspaper voice through type: serif body, Playfair heads, an ink drop cap */
  .article-content {
    p {
      font-family: var(--font-serif-body) !important;
      font-size: 1.2em !important;
      line-height: 2.05 !important;
      color: var(--ink-muted) !important;
      letter-spacing: 0.1px !important;

      @media (max-width: 768px) {
        font-size: 1.1em !important;
        line-height: 1.9 !important;
      }

      @media (max-width: 480px) {
        font-size: 1.05em !important;
        line-height: 1.8 !important;
      }
    }

    /* Drop cap on first paragraph */
    > p:first-of-type::first-letter {
      font-family: var(--font-serif);
      font-size: 4.2em;
      float: left;
      line-height: 0.8;
      padding-right: 10px;
      padding-top: 6px;
      color: var(--ink);
      font-weight: 700;

      @media (max-width: 480px) {
        font-size: 3em;
        padding-right: 6px;
        padding-top: 4px;
      }
    }

    strong {
      color: var(--ink) !important;
      font-family: var(--font-serif-body) !important;
    }

    h1, h2 {
      font-family: var(--font-serif) !important;
      color: var(--ink) !important;
      letter-spacing: -0.5px !important;
    }

    h3, h4, h5, h6 {
      font-family: var(--font-serif) !important;
      color: var(--ink) !important;
    }

    a {
      font-family: var(--font-serif-body) !important;
    }

    blockquote {
      border-left-color: var(--rose) !important;
      background: color-mix(in srgb, var(--rose-fill) 5%, transparent) !important;
      font-family: var(--font-serif-body) !important;
      color: var(--ink-muted) !important;
    }

    ul > li,
    ol > li,
    li {
      color: var(--ink-muted) !important;
    }

    ul > li::before {
      color: var(--rose) !important;
    }

    hr {
      border-top-color: var(--hairline-strong) !important;
    }

    table {
      th, td {
        border-color: var(--hairline-strong) !important;
      }

      th {
        background: color-mix(in srgb, var(--rose-fill) 6%, transparent) !important;
      }
    }

    img {
      box-shadow: var(--surface-shadow);
    }
  }
`;

const PostContainer = styled(m.div)`
  --font-sans: ${ARTICLE_SANS};
  font-family: var(--font-sans);
  border-radius: var(--r-xs);
  margin: 0.5em;
  max-width: 750px;
  width: 90%;
  padding: 0 1em;

  @media (max-width: 1200px) {
    padding-right: 36px;
  }

  @media (max-width: 480px) {
    padding: 0 0.5em;
    padding-right: 36px;
    width: 95%;
    margin: 0.25em;
  }
`;

/* Typographic sign-off (no box): a sparkle divider, then the thanks */
const ThanksSection = styled.div`
  max-width: 750px;
  width: 90%;
  margin: clamp(64px, 8vw, 96px) auto 40px;
  text-align: center;
`;

const ThanksBody = styled(FadeUpGroup)`
  display: flex;
  flex-direction: column;
  align-items: center;
  padding-top: 40px;
`;

const ThanksTitle = styled.h2`
  margin: 0 0 12px;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-title);
  font-size: clamp(34px, 2.6vw + 20px, 56px);
  font-weight: 360;
  letter-spacing: -0.025em;
  line-height: 0.98;
  text-transform: lowercase;
  color: var(--ink);
`;

const ThanksSubtitle = styled.p`
  margin: 0 0 28px;
  max-width: 46ch;
  font-family: var(--font-sans);
  font-size: 16px;
  color: var(--ink-muted);
  line-height: 1.6;
`;

const ShareLinks = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 10px;
`;

const HeroActionButton = styled.button`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  min-width: 36px;
  min-height: 36px;
  flex-shrink: 0;
  background: color-mix(in srgb, var(--ink) 8%, transparent);
  border: 1px solid var(--hairline-strong);
  border-radius: var(--r-pill);
  color: var(--ink-muted);
  cursor: pointer;
  transition:
    color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk),
    transform var(--dur-hover) var(--ease-silk);

  svg {
    width: 18px;
    height: 18px;
    min-width: 18px;
    min-height: 18px;
  }

  @media (hover: hover) {
    &:hover {
      background: color-mix(in srgb, var(--rose-fill) 16%, transparent);
      border-color: color-mix(in srgb, var(--rose) 60%, transparent);
      color: var(--ink);
      transform: translateY(-1px);
    }
  }

  &:active {
    transform: scale(0.97);
    transition-duration: var(--dur-press);
  }

  @media (prefers-reduced-motion: reduce) {
    &:hover,
    &:active {
      transform: none;
    }
  }
`;

const RecommendedSection = styled.div`
  max-width: 900px;
  width: 90%;
  margin: clamp(56px, 7vw, 88px) auto 40px;
`;

const CommentSectionWrapper = styled.div`
  max-width: 900px;
  width: 90%;
  margin: 0 auto 40px;
`;

/* H3 recipe (spec §3.3) */
const RecommendedTitle = styled.h3`
  margin: 0 0 24px;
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

const RecommendedGrid = styled(FadeUpGroup)`
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 20px;

  @media (max-width: 700px) {
    grid-template-columns: 1fr;
  }
`;

/* A supporter aside: honey hairline on the left, no box */
const InfoBanner = styled(FadeUp)`
  max-width: 750px;
  width: 90%;
  margin: 40px auto 0;
  padding: 14px 18px;
  background: color-mix(in srgb, var(--honey-fill) 7%, transparent);
  border-left: 2px solid var(--honey-fill);
  border-radius: 0 var(--r-sm) var(--r-sm) 0;
  display: flex;
  align-items: baseline;
  gap: 12px;
`;

const InfoLabel = styled.span`
  flex-shrink: 0;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 16px;
  font-weight: 450;
  line-height: 1.2;
  color: var(--honey);
  rotate: -3deg;
`;

const InfoText = styled.p`
  margin: 0;
  font-family: var(--font-sans);
  font-size: 14.5px;
  color: var(--ink-muted);
  line-height: 1.55;
`;

const SuperLegendText = styled.span`
  font-weight: 600;
  color: var(--honey);
`;

const ReportLink = styled.button`
  margin-top: 24px;
  padding: 4px 0;
  background: none;
  border: none;
  font-family: var(--font-sans);
  font-size: 13.5px;
  font-weight: 500;
  color: var(--ink-faint);
  cursor: pointer;
  text-decoration: underline;
  text-decoration-color: transparent;
  text-underline-offset: 4px;
  transition:
    color var(--dur-micro) var(--ease-silk),
    text-decoration-color var(--dur-micro) var(--ease-silk);

  @media (hover: hover) {
    &:hover {
      color: var(--rose);
      text-decoration-color: currentColor;
    }
  }
`;
