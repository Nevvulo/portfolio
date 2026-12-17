"use client";

import { useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { PageFooter } from "@/components/editorial/Colophon";
import { PageHeader } from "@/components/editorial/PageHeader";
import { Skeleton } from "@/components/generics/skeleton";
import { BlogView } from "@/components/layout/blog";
import {
  type BentoCardProps,
  BentoGrid,
  LabelFilter,
  NewsBubbles,
  SearchBar,
  SearchResultCard,
  UserInfoCard,
  useTimeTracking,
} from "@/components/learn";
import { FadeUp, FadeUpGroup } from "@/components/motion/FadeUp";
import { SimpleNavbar } from "@/components/navbar/simple";
import { Button } from "@/components/ui/Button";
import { STAGGER } from "@/constants/motion";
import type { SearchResult } from "@/hooks/useBlogSearch";
import { useDebounce } from "@/hooks/useDebounce";
import { useVeil } from "@/lib/veil-store";
import type { getPostsForBento } from "@/src/db/queries/blog";

// ---------------------------------------------------------------------------
// Types
// ---------------------------------------------------------------------------

type ServerPost = Awaited<ReturnType<typeof getPostsForBento>>[number];

interface LearnIndexProps {
  posts: ServerPost[];
}

const POSTS_PER_PAGE = 20;

// ---------------------------------------------------------------------------
// Page entrance (spec §5.4): the PageHeader plays 0–340ms, then the first
// content block follows at 420ms, one stagger step per block.
//
// The blocks below the header reveal on the shared observer, not `immediate`:
// whatever is on screen at load plays on the observer's first pass (t≈0), so
// its entrance delay slots it in after the header; anything below the fold
// waits to scroll in rather than playing out of sight. The delays only hold
// while the page is entering — after that, a block plays as it scrolls in.
// ---------------------------------------------------------------------------

const FIRST_BLOCK_MS = 420;

// ---------------------------------------------------------------------------
// Helpers: map Postgres rows -> BentoCardProps
// ---------------------------------------------------------------------------

function toBentoCard(post: ServerPost): BentoCardProps {
  return {
    id: post.id,
    slug: post.slug,
    title: post.title,
    description: post.description ?? "",
    contentType: (post.contentType ?? "article") as BentoCardProps["contentType"],
    coverImage: post.coverImage ?? undefined,
    youtubeId: post.youtubeId ?? undefined,
    labels: (post.labels ?? []) as string[],
    difficulty: (post.difficulty ?? undefined) as BentoCardProps["difficulty"],
    readTimeMins: post.readTimeMins ?? undefined,
    bentoSize: (post.bentoSize ?? "medium") as BentoCardProps["bentoSize"],
    viewCount: post.viewCount ?? 0,
    publishedAt: post.publishedAt ? new Date(post.publishedAt) : undefined,
    visibility: (post.visibility ?? "public") as BentoCardProps["visibility"],
  };
}

// ---------------------------------------------------------------------------
// Component
// ---------------------------------------------------------------------------

export default function LearnIndex({ posts }: LearnIndexProps) {
  // ---- Time tracking (Server Action heartbeat) ----
  useTimeTracking();

  // ---- Background: calm, live lava (spec §10.2 "/learn") ----
  useVeil({ intensity: 0.75, dimTo: 0.7, motion: "live", warm: 0, heroBoost: false });

  // ---- Client-side split: news vs articles ----
  const allBentoPosts = useMemo(() => posts.map(toBentoCard), [posts]);

  const newsPosts = useMemo(
    () => allBentoPosts.filter((p) => p.contentType === "news"),
    [allBentoPosts],
  );

  // Newest first as they arrive, except that anything marked "featured" leads
  // the page instead of sitting wherever its date happens to put it
  const allArticles = useMemo(() => {
    const articles = allBentoPosts.filter((p) => p.contentType !== "news");
    return [
      ...articles.filter((p) => p.bentoSize === "featured"),
      ...articles.filter((p) => p.bentoSize !== "featured"),
    ];
  }, [allBentoPosts]);

  // ---- Client-side pagination ----
  const [visibleCount, setVisibleCount] = useState(POSTS_PER_PAGE);
  const articlePosts = useMemo(
    () => allArticles.slice(0, visibleCount),
    [allArticles, visibleCount],
  );
  const hasMore = visibleCount < allArticles.length;
  const isLoadingMore = useRef(false);

  // One grid per loaded page, so each page that infinite scroll appends gets
  // its own reveal as it scrolls in (a grid that has already revealed would
  // show new cards with no entrance)
  const articlePages = useMemo(() => {
    const pages: BentoCardProps[][] = [];
    for (let i = 0; i < articlePosts.length; i += POSTS_PER_PAGE) {
      pages.push(articlePosts.slice(i, i + POSTS_PER_PAGE));
    }
    return pages;
  }, [articlePosts]);

  // ---- Search / label filter (inline, no Convex) ----
  // ?label= is read after mount rather than with useSearchParams(): that hook
  // makes this statically rendered page bail out to client-side rendering, so
  // the HTML would ship with no posts until JS hydrates.
  const router = useRouter();
  const newsHeadingId = useId();
  const articlesHeadingId = useId();

  const [query, setQuery] = useState("");
  const [selectedLabels, setSelectedLabels] = useState<string[]>([]);
  const [urlLabelsApplied, setUrlLabelsApplied] = useState(false);
  useEffect(() => {
    const param = new URLSearchParams(window.location.search).get("label");
    if (param) setSelectedLabels(param.split(",").filter(Boolean));
    setUrlLabelsApplied(true);
  }, []);
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [isSearching, setIsSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);

  // Derive all labels from the passed posts array
  const allLabels = useMemo(() => {
    // Keyed by how a label reads ("code-quality" and "code quality" are one
    // chip), keeping the first spelling seen
    const byName = new Map<string, string>();
    for (const p of posts) {
      if (Array.isArray(p.labels)) {
        for (const l of p.labels as string[]) {
          const name = l.replace(/-/g, " ").trim().toLowerCase();
          if (name && !byName.has(name)) byName.set(name, l);
        }
      }
    }
    return Array.from(byName.values()).sort();
  }, [posts]);

  const debouncedQuery = useDebounce(query, 300);

  const isSearchActive = query.length > 0 || selectedLabels.length > 0;
  const showGrid = !isSearchActive && articlePosts.length > 0;

  // Infinite-scroll observer. The trigger unmounts while a search is showing
  // (and on a ?label= load it is never mounted at first), so the observer is
  // re-attached whenever it comes back. Re-observing after each page also
  // fires once straight away, so a trigger still in view loads the next page.
  const loadMoreRef = useRef<HTMLDivElement | null>(null);

  // biome-ignore lint/correctness/useExhaustiveDependencies: showGrid (the trigger remounting) and visibleCount (each new page) are the triggers
  useEffect(() => {
    const el = loadMoreRef.current;
    if (!el || !hasMore) return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting && !isLoadingMore.current) {
          isLoadingMore.current = true;
          setVisibleCount((prev) => prev + POSTS_PER_PAGE);
          // Reset after a tick so the observer can fire again
          requestAnimationFrame(() => {
            isLoadingMore.current = false;
          });
        }
      },
      { rootMargin: "200px" },
    );

    observer.observe(el);
    return () => observer.disconnect();
  }, [hasMore, showGrid, visibleCount]);

  // Sync selected labels -> URL. Waits until ?label= has been read into
  // state, and skips when the URL already matches.
  // biome-ignore lint/correctness/useExhaustiveDependencies: only label changes should write the URL; the router is stable
  useEffect(() => {
    if (!urlLabelsApplied) return;
    const next = selectedLabels.length > 0 ? selectedLabels.join(",") : null;
    const params = new URLSearchParams(window.location.search);
    if (params.get("label") === next) return;
    if (next) {
      params.set("label", next);
    } else {
      params.delete("label");
    }
    const qs = params.toString();
    router.replace(`/learn${qs ? `?${qs}` : ""}`, { scroll: false });
  }, [selectedLabels, urlLabelsApplied]);

  // Perform search via /api/blog/search
  const performSearch = useCallback(async (searchQuery: string, labels: string[]) => {
    if (!searchQuery.trim() && labels.length === 0) {
      setResults(null);
      setSearchError(null);
      return;
    }

    setIsSearching(true);
    setSearchError(null);

    try {
      const params = new URLSearchParams();
      if (searchQuery.trim()) {
        params.set("q", searchQuery.trim());
      }
      if (labels.length > 0) {
        params.set("labels", labels.join(","));
      }
      params.set("limit", "20");

      const response = await fetch(`/api/blog/search?${params.toString()}`);

      const contentType = response.headers.get("content-type");
      if (!contentType?.includes("application/json")) {
        throw new Error("Search service unavailable");
      }

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Search failed");
      }

      setResults(data.results);
    } catch (err) {
      console.error("[LearnIndex search] Error:", err);
      setSearchError(err instanceof Error ? err.message : "Search failed");
      setResults([]);
    } finally {
      setIsSearching(false);
    }
  }, []);

  useEffect(() => {
    performSearch(debouncedQuery, selectedLabels);
  }, [debouncedQuery, selectedLabels, performSearch]);

  const toggleLabel = useCallback((label: string) => {
    setSelectedLabels((prev) =>
      prev.includes(label) ? prev.filter((l) => l !== label) : [...prev, label],
    );
  }, []);

  const clearLabels = useCallback(() => {
    setSelectedLabels([]);
  }, []);

  const clearAll = useCallback(() => {
    setQuery("");
    setSelectedLabels([]);
    setResults(null);
    setSearchError(null);
  }, []);

  // Posts come pre-fetched from server, so no loading state needed
  // (skeleton only shows when JS hasn't hydrated yet, which is handled by Suspense in page.tsx)
  const isLoading = false;

  // ---- Entrance choreography ----
  // news label → its bubbles (one step each) → the articles header and
  // filters → the grid (or the search results)
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setEntering(false), FIRST_BLOCK_MS);
    return () => window.clearTimeout(timer);
  }, []);
  const entranceDelay = (ms: number) => (entering ? ms : 0);

  const hasNews = newsPosts.length > 0;
  const newsSteps = hasNews ? 1 + Math.min(newsPosts.length, STAGGER.maxSteps) : 0;
  const articlesDelay = FIRST_BLOCK_MS + newsSteps * STAGGER.block;
  const headSteps = allLabels.length > 0 ? 2 : 1;
  const gridDelay = entranceDelay(articlesDelay + headSteps * STAGGER.block);

  // ---- Search status ----
  // Results stay mounted (dimmed) while a new search runs, so typing or
  // toggling a topic never blanks the list and replays its reveal
  const hasResults = !searchError && !!results && results.length > 0;
  const noResults = !isSearching && !searchError && !!results && results.length === 0;
  const statusText = isSearching
    ? "Searching…"
    : (searchError ?? (noResults ? "No articles found matching your search." : null));
  const announcement = !isSearchActive
    ? ""
    : isSearching
      ? "Searching…"
      : (searchError ??
        (results
          ? results.length === 0
            ? "No articles found matching your search."
            : `${results.length} ${results.length === 1 ? "article" : "articles"} found`
          : ""));

  return (
    <BlogView>
      <SimpleNavbar />

      <PageHeader
        title="explore"
        lede="Articles, tutorials, videos and clips. Mostly web dev, with some games and music."
      />

      <Content>
        {isLoading ? (
          <Column>
            <LoadingSkeleton />
          </Column>
        ) : (
          <>
            {/* News: short notes from Blake, set as chat bubbles */}
            {hasNews && (
              <Column>
                <NewsSection aria-labelledby={newsHeadingId}>
                  <FadeUp size="sm" delay={entranceDelay(FIRST_BLOCK_MS)}>
                    <SectionLabel id={newsHeadingId}>news</SectionLabel>
                  </FadeUp>
                  <NewsBubbles
                    posts={newsPosts as BentoCardProps[]}
                    revealDelay={entranceDelay(FIRST_BLOCK_MS + STAGGER.block)}
                  />
                </NewsSection>
              </Column>
            )}

            {/* Articles: the header and results sit in the page column; the
                bento grid lays itself out in the same column from full width */}
            <ArticlesSection aria-labelledby={articlesHeadingId}>
              <Column>
                <ArticlesHead baseDelay={entranceDelay(articlesDelay)} size="sm" blur={false}>
                  <ArticlesHeaderRow>
                    <SectionLabel id={articlesHeadingId}>latest</SectionLabel>
                    <ArticlesTools>
                      <UserInfoCard />
                      <SearchBar value={query} onChange={setQuery} />
                    </ArticlesTools>
                  </ArticlesHeaderRow>

                  {/* Label filter */}
                  {allLabels.length > 0 && (
                    <FilterContainer>
                      <LabelFilter
                        labels={allLabels}
                        selectedLabels={selectedLabels}
                        onToggle={toggleLabel}
                        onClear={selectedLabels.length > 0 ? clearLabels : undefined}
                        isLoading={false}
                      />
                    </FilterContainer>
                  )}
                </ArticlesHead>

                {/* Screen readers hear a one-line summary, not every result
                    (<output> is a polite live region) */}
                <output className="visually-hidden">{announcement}</output>

                {/* Search results */}
                {isSearchActive && (
                  <SearchResultsContainer>
                    {/* One status block that swaps its text: searching, then
                        the error or the empty result */}
                    {!hasResults && statusText && (
                      <SearchStatus delay={gridDelay}>
                        <StatusText>{statusText}</StatusText>
                        {(searchError || noResults) && (
                          <Button variant="ghost" size="sm" onClick={clearAll}>
                            clear search
                          </Button>
                        )}
                      </SearchStatus>
                    )}
                    {hasResults && results && (
                      <ResultsList
                        variant="lift"
                        size="sm"
                        stagger={STAGGER.block}
                        baseDelay={gridDelay}
                        aria-busy={isSearching}
                        $busy={isSearching}
                      >
                        {results.map((result, i) => (
                          <SearchResultCard
                            key={result.slug}
                            result={result}
                            prioritizeImage={i < 3}
                          />
                        ))}
                      </ResultsList>
                    )}
                  </SearchResultsContainer>
                )}

                {/* Nothing published yet (the grid reveals its own empty state) */}
                {!isSearchActive && articlePosts.length === 0 && (
                  <BentoGrid posts={[]} baseDelay={gridDelay} />
                )}
              </Column>

              {showGrid && (
                <>
                  {/* Each page reveals its cards on a diagonal as it scrolls in */}
                  <ArticlePages>
                    {articlePages.map((page, i) => (
                      // biome-ignore lint/suspicious/noArrayIndexKey: pages only ever append, so the index is a page's identity
                      <BentoGrid key={i} posts={page} baseDelay={gridDelay} />
                    ))}
                  </ArticlePages>

                  {/* Infinite scroll trigger */}
                  <LoadMoreTrigger ref={loadMoreRef}>
                    {hasMore && (
                      <LoadingIndicator aria-label="Loading more articles">
                        <LoadingDot $delay={0} />
                        <LoadingDot $delay={0.16} />
                        <LoadingDot $delay={0.32} />
                      </LoadingIndicator>
                    )}
                  </LoadMoreTrigger>
                </>
              )}
            </ArticlesSection>
          </>
        )}
      </Content>

      <PageFooter />
    </BlogView>
  );
}

// ===========================================================================
// Styled Components
// ===========================================================================

const Content = styled.div`
  width: 100%;
  /* the page footer brings its own gap */
`;

/** The page column, aligned with SiteNav and PageHeader */
const Column = styled.div`
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
`;

/** H3 recipe (spec §3.3) in --ink-muted: these label the page's two streams */
const SectionLabel = styled.h2`
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: clamp(24px, 1vw + 18px, 30px);
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.15;
  text-transform: lowercase;
  color: var(--ink-muted);
`;

/* News reads as a short thread from Blake, hung off the right of the column */
const NewsSection = styled.section`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 14px;
  width: min(100%, 460px);
  margin: 0 0 clamp(56px, 7vw, 96px) auto;
  text-align: right;

  /* the label lines up with the bubbles, not the avatar gutter */
  & > :first-child {
    padding-right: 48px;
  }

  @media (max-width: 600px) {
    width: 100%;
  }
`;

const ArticlesSection = styled.section`
  display: flex;
  flex-direction: column;
`;

const ArticlesHead = styled(FadeUpGroup)`
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-bottom: 32px;
`;

const ArticlesHeaderRow = styled.div`
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px 32px;
`;

/* One row beside the "articles" label, so the search field keeps its baseline */
const ArticlesTools = styled.div`
  display: flex;
  align-items: center;
  justify-content: flex-end;
  flex-wrap: nowrap;
  gap: 12px 24px;
  min-width: 0;

  @media (max-width: 640px) {
    width: 100%;
    flex-direction: column-reverse;
    align-items: stretch;
  }
`;

const FilterContainer = styled.div`
  min-width: 0;
`;

const SearchResultsContainer = styled.div`
  width: 100%;
`;

const SearchStatus = styled(FadeUp).attrs({ size: "sm" })`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 16px;
  padding: 24px 0 48px;
`;

const StatusText = styled.p`
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-text);
  font-size: clamp(20px, 0.9vw + 16px, 26px);
  font-weight: 360;
  line-height: 1.38;
  color: var(--ink-muted);
`;

/* Dims (rather than unmounts) while a new search runs */
const ResultsList = styled(FadeUpGroup)<{ $busy: boolean }>`
  display: flex;
  flex-direction: column;
  gap: 16px;
  opacity: ${(p) => (p.$busy ? 0.55 : 1)};
  transition: opacity var(--dur-micro) var(--ease-silk);
`;

/* The loaded pages stack with the grid's own gap between them */
const ArticlePages = styled.div`
  display: flex;
  flex-direction: column;
  gap: 16px;

  @media (max-width: 900px) {
    gap: 14px;
  }

  @media (max-width: 600px) {
    gap: 16px;
  }
`;

// Infinite scroll loading components
const LoadMoreTrigger = styled.div`
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 20px;
`;

/* <output> is a polite live region (implicit role="status") */
const LoadingIndicator = styled.output`
  display: flex;
  gap: 8px;
  align-items: center;
`;

const breathe = keyframes`
  0%, 100% { opacity: 0.35; transform: scale(0.8); }
  50% { opacity: 1; transform: scale(1); }
`;

const LoadingDot = styled.span<{ $delay: number }>`
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--rose-fill);
  animation: ${breathe} 1.1s var(--ease-sway) infinite;
  animation-delay: ${(p) => p.$delay}s;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
    opacity: 0.6;
  }
`;

// Pre-generated widths for skeleton labels (matching LabelFilter)
const SKELETON_LABEL_WIDTHS = [52, 78, 64, 45, 88, 56, 72, 94, 48, 82, 60, 75, 68, 42, 86];

// Loading skeleton that matches the actual layout
function LoadingSkeleton() {
  return (
    <>
      {/* News skeleton */}
      <NewsSection>
        <SectionLabel as="p">news</SectionLabel>
        <SkeletonNewsBubbles>
          <SkeletonBubble />
          <SkeletonNewsAvatar />
        </SkeletonNewsBubbles>
      </NewsSection>

      {/* Articles skeleton */}
      <ArticlesSection>
        <SkeletonHead>
          <ArticlesHeaderRow>
            <SectionLabel as="p">latest</SectionLabel>
            <UserCardSkeleton>
              <SkeletonAvatar />
              <SkeletonName />
              <SkeletonXpBadge />
            </UserCardSkeleton>
          </ArticlesHeaderRow>

          {/* Label filter skeleton */}
          <SkeletonLabelsRow>
            {SKELETON_LABEL_WIDTHS.map((width, i) => (
              // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length skeleton row
              <SkeletonLabelPill key={i} $width={width} />
            ))}
          </SkeletonLabelsRow>
        </SkeletonHead>

        <SkeletonBentoGrid>
          <SkeletonBentoCard $cols={3} $rows={2} />
          <SkeletonBentoCard $cols={2} $rows={2} />
          <SkeletonBentoCard $cols={2} $rows={1} />
          <SkeletonBentoCard $cols={2} $rows={1} />
          <SkeletonBentoCard $cols={1} $rows={1} />
        </SkeletonBentoGrid>
      </ArticlesSection>
    </>
  );
}

const SkeletonHead = styled.div`
  display: flex;
  flex-direction: column;
  gap: 20px;
  margin-bottom: 32px;
`;

// User card skeleton styles - matches UserInfoCard's signed-in pill
const UserCardSkeleton = styled.div`
  border: 1px solid var(--hairline);
  border-radius: var(--r-pill);
  padding: 6px 14px 6px 6px;
  display: flex;
  align-items: center;
  gap: 12px;
  flex-shrink: 0;
  width: fit-content;
`;

const SkeletonAvatar = styled(Skeleton)`
  width: 40px;
  height: 40px;
  border-radius: 50%;
  flex-shrink: 0;
`;

const SkeletonName = styled(Skeleton)`
  width: 60px;
  height: 15px;
  border-radius: var(--r-xs);
`;

const SkeletonXpBadge = styled(Skeleton)`
  width: 90px;
  height: 24px;
  border-radius: var(--r-pill);
`;

// News bubbles skeleton - matches NewsBubbles layout
const SkeletonNewsBubbles = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 6px;
  width: 100%;
  padding-right: 48px;
  position: relative;
`;

const SkeletonBubble = styled(Skeleton)`
  width: 100%;
  height: 104px;
  border-radius: var(--r-md) var(--r-md) 4px var(--r-md);
`;

const SkeletonNewsAvatar = styled(Skeleton)`
  width: 36px;
  height: 36px;
  border-radius: 50%;
  position: absolute;
  bottom: 0;
  right: 0;
`;

// Bento grid skeleton - matches the 5-column layout
const SkeletonBentoGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(5, 1fr);
  grid-auto-rows: 200px;
  gap: 16px;
  box-sizing: border-box;
  contain: layout style;
  overflow: hidden;

  @media (max-width: 1200px) {
    grid-template-columns: repeat(4, 1fr);
    grid-auto-rows: 180px;
  }

  @media (max-width: 900px) {
    grid-template-columns: repeat(2, 1fr);
    grid-auto-rows: 180px;
    gap: 14px;
  }

  @media (max-width: 600px) {
    grid-template-columns: 1fr;
    grid-auto-rows: auto;
    gap: 16px;
  }
`;

const SkeletonBentoCard = styled(Skeleton)<{ $cols: number; $rows: number }>`
  border-radius: var(--r-lg);
  grid-column: span ${(p) => p.$cols};
  grid-row: span ${(p) => p.$rows};

  @media (max-width: 900px) {
    grid-column: span ${(p) => Math.min(p.$cols, 2)};
  }

  @media (max-width: 600px) {
    grid-column: span 1 !important;
    grid-row: span 1 !important;
    min-height: 200px;
  }
`;

const SkeletonLabelsRow = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const SkeletonLabelPill = styled(Skeleton)<{ $width: number }>`
  width: ${(p) => p.$width + 28}px;
  height: 34px;
  border-radius: var(--r-pill);
  flex-shrink: 0;
`;
