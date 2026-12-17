import { useMutation, useQuery as useRQ } from "@tanstack/react-query";
import { Gift, Package, Sparkles } from "lucide-react";
import Head from "next/head";
import { useCallback, useEffect, useRef, useState } from "react";
import styled, { keyframes } from "styled-components";
import { PageFooter } from "@/components/editorial/Colophon";
import { PageHeader } from "@/components/editorial/PageHeader";
import { FadeUp, FadeUpGroup } from "@/components/motion/FadeUp";
import { Button } from "@/components/ui/Button";
import { STAGGER } from "@/constants/motion";
import { useVeil } from "@/lib/veil-store";
import { claimTierItem, getAvailableClaimables, getVaultContent } from "@/src/db/client/inventory";
import { SimpleNavbar } from "../../components/navbar/simple";
import { PreviewModal, VaultCard, VaultGrid, type VaultItem } from "../../components/vault";
import { RARITY_COLORS, type Rarity } from "../../constants/rarity";

const ITEMS_PER_PAGE = 12;

/** The first content block follows the PageHeader entrance (spec §5.4) */
const FIRST_BLOCK_DELAY_MS = 420;
/** ms between claimable cards */
const CLAIM_STAGGER_MS = 60;

/**
 * True while the page entrance plays (spec §5.4). A block that reveals by then
 * was on screen at load, so it waits its turn behind the PageHeader; anything
 * that mounts or scrolls in later plays straight away.
 */
function useEntering(): boolean {
  const [entering, setEntering] = useState(true);
  useEffect(() => {
    const timer = window.setTimeout(() => setEntering(false), FIRST_BLOCK_DELAY_MS);
    return () => window.clearTimeout(timer);
  }, []);
  return entering;
}

export default function VaultPage() {
  useVeil({ intensity: 0.7, dimTo: 0.72, motion: "live", warm: 0, heroBoost: false });
  const entering = useEntering();
  const [offset, setOffset] = useState(0);
  const [accumulatedItems, setAccumulatedItems] = useState<VaultItem[]>([]);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [previewItem, setPreviewItem] = useState<VaultItem | null>(null);
  const loadMoreRef = useRef<HTMLDivElement>(null);

  // Claimables data
  const { data: claimables } = useRQ({
    queryKey: ["claimables"],
    queryFn: () => getAvailableClaimables(),
  });
  const claimTierItemMutation = useMutation({
    mutationFn: (tierClaimableId: number) => claimTierItem(tierClaimableId),
  });
  const [claimingId, setClaimingId] = useState<number | null>(null);

  // Vault files pagination
  const { data: result } = useRQ({
    queryKey: ["vault", "content", offset],
    queryFn: () => getVaultContent(ITEMS_PER_PAGE, offset),
  });

  useEffect(() => {
    if (result?.items) {
      const items = result.items;
      setAccumulatedItems((prev) => {
        if (offset === 0) {
          return items;
        }
        const existingIds = new Set(prev.map((i) => i.id));
        const newItems = items.filter((i) => !existingIds.has(i.id));
        return [...prev, ...newItems];
      });
      setIsLoadingMore(false);
    }
  }, [result, offset]);

  const hasMoreRef = useRef(false);
  const isLoadingMoreRef = useRef(false);
  hasMoreRef.current = result?.hasMore ?? false;
  isLoadingMoreRef.current = isLoadingMore;

  const handleLoadMore = useCallback(() => {
    if (hasMoreRef.current && !isLoadingMoreRef.current) {
      setIsLoadingMore(true);
      setOffset((prev) => prev + ITEMS_PER_PAGE);
    }
  }, []);

  const hasItems = accumulatedItems.length > 0;

  // biome-ignore lint/correctness/useExhaustiveDependencies: `hasItems` is the trigger; the load-more sentinel only mounts once there are items to observe
  useEffect(() => {
    const element = loadMoreRef.current;
    if (!element) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0]?.isIntersecting) handleLoadMore();
      },
      { threshold: 0.1, rootMargin: "200px" },
    );
    observer.observe(element);
    return () => observer.disconnect();
  }, [handleLoadMore, hasItems]);

  const handleClaim = async (tierClaimableId: number) => {
    setClaimingId(tierClaimableId);
    try {
      await claimTierItemMutation.mutateAsync(tierClaimableId);
    } catch (error) {
      alert(error instanceof Error ? error.message : "Failed to claim item");
    } finally {
      setClaimingId(null);
    }
  };

  const hasUnclaimed = claimables && claimables.length > 0;
  const isLoading = result === undefined;
  const hasMore = result?.hasMore ?? false;

  // Entrance timeline (spec §5.4): each block on screen at load follows the one above it
  const claimsDelay = FIRST_BLOCK_DELAY_MS + STAGGER.block;
  const downloadsLabelDelay = hasUnclaimed
    ? claimsDelay + Math.min(claimables.length, STAGGER.maxSteps) * CLAIM_STAGGER_MS
    : FIRST_BLOCK_DELAY_MS;
  const downloadsDelay = downloadsLabelDelay + STAGGER.block;
  const onEntrance = (ms: number) => (entering ? ms : 0);

  return (
    <PageWrapper>
      <SimpleNavbar />
      <PageHeader
        title="vault"
        annotation="legends only"
        lede="Instant downloadables & fun stuff for supporters."
      />

      <ContentContainer>
        {/* Unclaimed Tier Items */}
        {hasUnclaimed && (
          <VaultSection>
            <SectionLabel forwardedAs="h2" size="sm" delay={onEntrance(FIRST_BLOCK_DELAY_MS)}>
              <Gift size={18} aria-hidden="true" /> Unclaimed Items
            </SectionLabel>
            <ClaimableScroll
              stagger={CLAIM_STAGGER_MS}
              baseDelay={onEntrance(claimsDelay)}
              size="sm"
              variant="lift"
            >
              {claimables.map((claimable) => {
                const item = claimable.item;
                if (!item) return null;
                const rarity = item.rarity as Rarity;
                const config = RARITY_COLORS[rarity] || RARITY_COLORS.common;
                return (
                  <ClaimCard key={claimable.id} $glowColor={config.color}>
                    <ClaimCardGlow $gradient={config.gradient} />
                    {item.iconUrl ? (
                      <ClaimIcon src={item.iconUrl} alt={item.name} />
                    ) : (
                      <ClaimIconPlaceholder $color={config.color}>
                        <Sparkles size={28} />
                      </ClaimIconPlaceholder>
                    )}
                    <ClaimName>{item.name}</ClaimName>
                    <ClaimRarity $color={config.color}>{config.label}</ClaimRarity>
                    {claimable.headline && <ClaimHeadline>{claimable.headline}</ClaimHeadline>}
                    <ClaimButtonSlot>
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => handleClaim(claimable.id)}
                        disabled={claimingId === claimable.id}
                      >
                        {claimingId === claimable.id ? "Claiming..." : "Claim"}
                      </Button>
                    </ClaimButtonSlot>
                  </ClaimCard>
                );
              })}
            </ClaimableScroll>
          </VaultSection>
        )}

        {/* Vault Downloads (existing) */}
        <VaultSection>
          <SectionLabel forwardedAs="h2" size="sm" delay={onEntrance(downloadsLabelDelay)}>
            <Package size={18} aria-hidden="true" /> Vault Downloads
          </SectionLabel>
          {isLoading ? (
            <FadeUp variant="lift" delay={onEntrance(downloadsDelay)}>
              <LoadingSkeleton />
            </FadeUp>
          ) : accumulatedItems.length === 0 ? (
            <FadeUp delay={onEntrance(downloadsDelay)}>
              <EmptyState>
                <EmptyTitle>The vault is empty</EmptyTitle>
                <EmptyNote>Check back soon for exclusive content!</EmptyNote>
              </EmptyState>
            </FadeUp>
          ) : (
            <>
              <VaultGrid revealDelay={onEntrance(downloadsDelay)}>
                {accumulatedItems.map((item) => (
                  <VaultCard key={item.id} item={item} onPreview={(item) => setPreviewItem(item)} />
                ))}
              </VaultGrid>
              <LoadMoreTrigger ref={loadMoreRef}>
                {isLoadingMore && hasMore && (
                  <LoadingIndicator>
                    <LoadingDot $delay={0} />
                    <LoadingDot $delay={0.1} />
                    <LoadingDot $delay={0.2} />
                  </LoadingIndicator>
                )}
              </LoadMoreTrigger>
            </>
          )}
        </VaultSection>
      </ContentContainer>

      {/* Modals */}
      {previewItem && <PreviewModal item={previewItem} onClose={() => setPreviewItem(null)} />}

      <PageFooter />

      <Head key="vault">
        <title>Vault | Nevulo</title>
        <meta
          name="description"
          content="Access exclusive downloads, resources, and tier-restricted content in the vault."
        />
        <meta property="og:title" content="Vault | Nevulo" />
        <meta
          property="og:description"
          content="Access exclusive downloads, resources, and tier-restricted content."
        />
        <meta property="og:url" content="https://nev.so/vault" />
        <meta
          property="og:image"
          content="https://nev.so/api/og?title=Vault&subtitle=Exclusive%20Content"
        />
        <meta property="og:image:width" content="1200" />
        <meta property="og:image:height" content="630" />
        <meta property="og:site_name" content="Nevulo" />
        <meta property="og:type" content="website" />
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content="Vault | Nevulo" />
        <meta
          name="twitter:description"
          content="Access exclusive downloads, resources, and tier-restricted content."
        />
        <meta
          name="twitter:image"
          content="https://nev.so/api/og?title=Vault&subtitle=Exclusive%20Content"
        />
      </Head>
    </PageWrapper>
  );
}

function LoadingSkeleton() {
  return (
    <SkeletonGrid aria-hidden="true">
      {Array.from({ length: 6 }).map((_, i) => (
        // biome-ignore lint/suspicious/noArrayIndexKey: fixed-length skeleton grid
        <SkeletonCard key={i}>
          <SkeletonThumbnail />
          <SkeletonContent>
            <SkeletonTitle />
            <SkeletonDescription />
            <SkeletonMeta />
          </SkeletonContent>
        </SkeletonCard>
      ))}
    </SkeletonGrid>
  );
}

// Styled components

const PageWrapper = styled.div`
  min-height: 100vh;
  width: 100%;
  display: flex;
  flex-direction: column;
`;

const ContentContainer = styled.main`
  flex: 1;
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
  /* the page footer brings its own gap */
`;

const VaultSection = styled.section`
  & + & {
    margin-top: clamp(56px, 7vw, 88px);
  }
`;

/* the H3 recipe (spec §3.3) in --ink-muted, on a semantic h2 */
const SectionLabel = styled(FadeUp)`
  display: flex;
  align-items: center;
  gap: 10px;
  margin: 0 0 24px;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: clamp(24px, 1vw + 18px, 30px);
  font-weight: 480;
  letter-spacing: -0.012em;
  line-height: 1.15;
  text-transform: lowercase;
  color: var(--ink-muted);

  svg {
    flex: none;
    color: var(--rose-fill);
  }
`;

// Claimable items
const ClaimableScroll = styled(FadeUpGroup)`
  display: flex;
  gap: 16px;
  overflow-x: auto;
  /* the cards' reveal travel stays inside the bottom padding, never a scrollbar */
  overflow-y: hidden;
  padding: 4px 2px 12px;
  scrollbar-width: thin;
`;

const ClaimCard = styled.div<{ $glowColor: string }>`
  flex-shrink: 0;
  width: 208px;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  border-radius: var(--r-lg);
  padding: 22px 18px 18px;
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  position: relative;
  overflow: hidden;
  transition: border-color var(--dur-micro) var(--ease-silk);

  /* rarity glow, pre-painted; only its opacity animates */
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    box-shadow: inset 0 0 28px ${(p) => p.$glowColor}22;
    opacity: 0;
    transition: opacity var(--dur-hover) var(--ease-silk);
    pointer-events: none;
  }

  @media (hover: hover) {
    &:hover {
      border-color: ${(p) => p.$glowColor}66;
    }

    &:hover::after {
      opacity: 1;
    }
  }
`;

const ClaimCardGlow = styled.div<{ $gradient: string }>`
  position: absolute;
  top: 0;
  left: 0;
  right: 0;
  height: 3px;
  background: ${(p) => p.$gradient};
`;

const ClaimIcon = styled.img`
  width: 56px;
  height: 56px;
  border-radius: var(--r-sm);
  object-fit: cover;
`;

const ClaimIconPlaceholder = styled.div<{ $color: string }>`
  width: 56px;
  height: 56px;
  border-radius: var(--r-sm);
  display: flex;
  align-items: center;
  justify-content: center;
  background: ${(p) => p.$color}22;
  color: ${(p) => p.$color};
`;

const ClaimName = styled.div`
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: 18px;
  font-weight: 560;
  line-height: 1.2;
  color: var(--ink);
  text-align: center;
`;

const ClaimRarity = styled.div<{ $color: string }>`
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 600;
  text-transform: lowercase;
  color: ${(p) => p.$color};
`;

const ClaimHeadline = styled.div`
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 14px;
  font-weight: 450;
  line-height: 1.25;
  color: var(--honey);
  text-align: center;
`;

const ClaimButtonSlot = styled.div`
  display: flex;
  justify-content: center;
  width: 100%;
  margin-top: 6px;
`;

const EmptyState = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 10px;
  padding: 72px 24px;
  border-radius: var(--r-lg);
  border: 1px dashed var(--hairline-strong);
  text-align: center;
`;

const EmptyTitle = styled.p`
  margin: 0;
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: 28px;
  font-weight: 400;
  line-height: 1.2;
  text-transform: lowercase;
  color: var(--ink);
`;

const EmptyNote = styled.p`
  margin: 0;
  font-family: var(--font-hand);
  font-variation-settings: var(--hand-axes);
  font-size: 17px;
  font-weight: 450;
  line-height: 1.2;
  text-transform: lowercase;
  color: var(--rose);
  rotate: -2deg;
`;

const LoadMoreTrigger = styled.div`
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 20px;
`;

const LoadingIndicator = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
`;

const bounce = keyframes`
  0%, 100% { transform: translateY(0); opacity: 0.6; }
  50% { transform: translateY(-8px); opacity: 1; }
`;

const LoadingDot = styled.div<{ $delay: number }>`
  width: 10px;
  height: 10px;
  border-radius: 50%;
  background: var(--rose-fill);
  opacity: 0.6;
  animation: ${bounce} 0.6s var(--ease-sway) infinite;
  animation-delay: ${(p) => p.$delay}s;

  @media (prefers-reduced-motion: reduce) {
    animation: none;
  }
`;

/* skeletons breathe (opacity only) instead of sweeping a gradient */
const breathe = keyframes`
  from { opacity: 1; }
  to { opacity: 0.45; }
`;

const skeletonFill = `
  background: color-mix(in srgb, var(--ink) 7%, transparent);
`;

const SkeletonGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 20px;
  animation: ${breathe} 1.1s var(--ease-sway) infinite alternate;
  @media (max-width: 1100px) { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; }
  @media (max-width: 640px) { grid-template-columns: minmax(0, 1fr); gap: 14px; }
  @media (prefers-reduced-motion: reduce) { animation: none; }
`;

const SkeletonCard = styled.div`
  padding: 10px;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  border-radius: var(--r-lg);
  overflow: hidden;
`;

const SkeletonThumbnail = styled.div`
  aspect-ratio: 16 / 9;
  border-radius: var(--r-md);
  ${skeletonFill}
`;

const SkeletonContent = styled.div`
  padding: 14px 6px 6px;
`;

const SkeletonTitle = styled.div`
  height: 20px;
  width: 80%;
  border-radius: var(--r-xs);
  margin-bottom: 10px;
  ${skeletonFill}
`;

const SkeletonDescription = styled.div`
  height: 14px;
  width: 100%;
  border-radius: var(--r-xs);
  margin-bottom: 14px;
  ${skeletonFill}
`;

const SkeletonMeta = styled.div`
  display: flex;
  gap: 8px;
  &::before, &::after {
    content: "";
    height: 22px;
    width: 60px;
    border-radius: var(--r-pill);
    ${skeletonFill}
  }
`;
