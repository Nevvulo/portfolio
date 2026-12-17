import { useQuery as useRQ } from "@tanstack/react-query";
import { ArrowLeft, Camera, FileText, ImagePlus, Pencil } from "lucide-react";
import Head from "next/head";
import Link from "next/link";
import { useRouter } from "next/router";
import { useRef, useState } from "react";
import styled from "styled-components";
import { SimpleNavbar } from "@/components/navbar/simple";
import { getMeForProfile, getUserByUsername, getUserContributions } from "@/src/db/client/profile";
import type { ProfileLink } from "@/src/db/types";
import { useUser } from "@/src/lib/auth";
import { SupporterBadge, SupporterBadges } from "../../components/badges/supporter-badges";
import { ContributionsModal } from "../../components/profile/ContributionsModal";
import { ProfileLinkButton } from "../../components/profile/ProfileLinkButton";
import { ProfileLinkEditor } from "../../components/profile/ProfileLinkEditor";
import { BadgeType } from "../../constants/badges";
import { LOUNGE_COLORS, TIER_INFO } from "../../constants/theme";
import type { Tier } from "../../types/tiers";

export const getServerSideProps = () => ({ props: {} });

/** Shape of the users.profile_links jsonb column */

export default function ProfilePage() {
  const router = useRouter();
  const { username } = router.query;
  const { isSignedIn } = useUser();
  const [showContributions, setShowContributions] = useState(false);
  const [showLinkEditor, setShowLinkEditor] = useState(false);
  const [bannerUploading, setBannerUploading] = useState(false);
  const bannerInputRef = useRef<HTMLInputElement>(null);

  const { data: user } = useRQ({
    queryKey: ["user", "byUsername", username],
    queryFn: () => getUserByUsername(username as string),
    enabled: typeof username === "string",
  });

  const { data: currentUser } = useRQ({
    queryKey: ["user", "me", "profile"],
    queryFn: () => getMeForProfile(),
    enabled: !!isSignedIn,
  });

  const isOwnProfile = currentUser?.id === user?.id;

  const { data: contributions } = useRQ({
    queryKey: ["user", "contributions", user?.id],
    queryFn: () => (user ? getUserContributions(user.id) : null),
    enabled: !!user?.id,
  });

  async function handleBannerUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;

    setBannerUploading(true);
    try {
      const reader = new FileReader();
      const base64 = await new Promise<string>((resolve, reject) => {
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });

      const res = await fetch("/api/user/banner", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ image: base64, focalY: 50 }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.error || "Upload failed");
      }
    } catch (err) {
      console.error("Banner upload failed:", err);
    } finally {
      setBannerUploading(false);
      if (bannerInputRef.current) bannerInputRef.current.value = "";
    }
  }

  if (!username || typeof username !== "string") {
    return null;
  }

  if (user === undefined) {
    return (
      <Container data-theme="dark">
        <SimpleNavbar />
        <LoadingText>Loading profile...</LoadingText>
      </Container>
    );
  }

  if (user === null) {
    return (
      <>
        <Head>
          <title>User not found | Nevulo</title>
        </Head>
        <Container data-theme="dark">
          <SimpleNavbar />
          <NotFoundCard>
            <NotFoundTitle>User not found</NotFoundTitle>
            <NotFoundText>
              The user @{username} doesn't exist or hasn't set up their profile yet.
            </NotFoundText>
            <BackLink href="/">
              <ArrowLeft size={16} />
              Go home
            </BackLink>
          </NotFoundCard>
        </Container>
      </>
    );
  }

  const memberSince = new Date(user.createdAt).toLocaleDateString("en-US", {
    month: "short",
    year: "numeric",
  });

  const tierColor = TIER_INFO[user.tier as Tier]?.color || "#9CA3AF";
  const isFreeTier = user.tier === "free";

  const nameColor =
    isFreeTier && user.discordHighestRole?.color
      ? `#${user.discordHighestRole.color.toString(16).padStart(6, "0")}`
      : tierColor;

  const profileLinks: ProfileLink[] = user.profileLinks ?? [];

  return (
    <>
      <Head>
        <title>
          {user.displayName} (@{user.username}) - nevulo
        </title>
        <meta name="description" content={user.bio || `${user.displayName}'s profile on nevulo`} />
        <meta property="og:title" content={`${user.displayName} | Nevulo`} />
        <meta property="og:description" content={user.bio || `${user.displayName}'s profile`} />
        <meta property="og:site_name" content="Nevulo" />
        {user.avatarUrl && <meta property="og:image" content={user.avatarUrl} />}
        <meta name="twitter:card" content="summary_large_image" />
        <meta name="twitter:title" content={`${user.displayName} | Nevulo`} />
      </Head>

      <Container data-theme="dark">
        <SimpleNavbar />

        {/* Banner */}
        <BannerWrapper>
          <Banner $url={user.bannerUrl ?? undefined} $focalY={user.bannerFocalY ?? 50}>
            {!user.bannerUrl && <BannerGradient $tier={user.tier as Tier} />}
            <BannerOverlay />
          </Banner>
          {isOwnProfile && (
            <BannerEditButton
              onClick={() => bannerInputRef.current?.click()}
              disabled={bannerUploading}
              title="Change banner"
            >
              {bannerUploading ? (
                "..."
              ) : user.bannerUrl ? (
                <Camera size={16} />
              ) : (
                <ImagePlus size={16} />
              )}
            </BannerEditButton>
          )}
          <input
            ref={bannerInputRef}
            type="file"
            accept="image/jpeg,image/png,image/webp,image/gif"
            style={{ display: "none" }}
            onChange={handleBannerUpload}
          />
        </BannerWrapper>

        {/* Avatar */}
        <AvatarWrapper>
          <Avatar src={user.avatarUrl ?? undefined} alt={user.displayName} />
        </AvatarWrapper>

        {/* Profile Info */}
        <ProfileInfo>
          <NameRow>
            <DisplayName $color={nameColor}>{user.displayName}</DisplayName>
            {user.isCreator && <StaffBadge>staff</StaffBadge>}
          </NameRow>
          <UsernameRow>
            <span>@{user.username}</span>
            <Dot />
            <span>{memberSince}</span>
          </UsernameRow>

          <BadgesLine>
            {!isFreeTier && (
              <SupporterBadge
                type={user.tier === "tier2" ? BadgeType.SUPER_LEGEND_2 : BadgeType.SUPER_LEGEND}
                showLabel
                size="medium"
              />
            )}
            <SupporterBadges
              size="medium"
              supporterData={{
                discordHighestRole: user.discordHighestRole,
                discordBooster: user.discordBooster,
              }}
            />
          </BadgesLine>

          {user.bio && <Bio>{user.bio}</Bio>}
        </ProfileInfo>

        {/* Links Section */}
        <LinksSection>
          {profileLinks.length > 0 && (
            <LinksStack>
              {profileLinks.map((link, index) => (
                <ProfileLinkButton
                  key={`${link.type}-${link.serviceKey ?? link.title}-${index}`}
                  type={link.type}
                  serviceKey={link.serviceKey}
                  url={link.url}
                  title={link.title}
                />
              ))}
            </LinksStack>
          )}

          {isOwnProfile && (
            <EditLinksButton onClick={() => setShowLinkEditor(true)}>
              <Pencil size={16} />
              {profileLinks.length > 0 ? "Edit Links" : "Add Links"}
            </EditLinksButton>
          )}
        </LinksSection>

        {/* Article Contributions */}
        {contributions && contributions.length > 0 && (
          <ContributionsSection>
            <ContributionsButton onClick={() => setShowContributions(true)}>
              <FileText size={18} />
              <span>
                {contributions.length} article contribution{contributions.length !== 1 ? "s" : ""}
              </span>
            </ContributionsButton>
          </ContributionsSection>
        )}

        {/* Spacer to push footer down */}
        <Spacer />

        {/* Modals */}
        <ContributionsModal
          isOpen={showContributions}
          onClose={() => setShowContributions(false)}
          userId={user.id}
          userName={user.displayName}
        />

        {isOwnProfile && (
          <ProfileLinkEditor
            isOpen={showLinkEditor}
            onClose={() => setShowLinkEditor(false)}
            currentLinks={profileLinks}
            userTier={user.tier as "free" | "tier1" | "tier2"}
          />
        )}

        <BottomSpacer />
      </Container>
    </>
  );
}

// ── Styled Components ──

/* The profile is dark-only: data-theme="dark" re-scopes the tokens so the
   nested SiteNav reads light-on-dark in both modes (the /work mechanism) */
const Container = styled.div`
  min-height: 100vh;
  display: flex;
  flex-direction: column;
  align-items: center;
  color: var(--ink);
  /* no background of its own: the site veil shows through */
`;

const Spacer = styled.div`
  flex: 1;
`;

const LoadingText = styled.p`
  color: var(--ink-faint);
  margin-top: 4rem;
`;

const NotFoundCard = styled.div`
  background: var(--surface);
  border: 1px solid var(--surface-border);
  border-radius: var(--r-md);
  padding: 2rem;
  text-align: center;
  max-width: 400px;
  margin-top: 4rem;
`;

const NotFoundTitle = styled.h1`
  font-size: 1.5rem;
  font-weight: 700;
  color: var(--ink);
  margin: 0 0 0.5rem;
`;

const NotFoundText = styled.p`
  color: var(--ink-muted);
  margin: 0 0 1.5rem;
`;

const BackLink = styled(Link)`
  display: inline-flex;
  align-items: center;
  gap: 0.5rem;
  color: var(--lilac);
  text-decoration: none;
  font-weight: 500;

  &:hover {
    text-decoration: underline;
  }
`;

// ── Banner ──

const BannerWrapper = styled.div`
  width: 100%;
  max-width: 100%;
  position: relative;
`;

const Banner = styled.div<{ $url?: string; $focalY: number }>`
  height: 220px;
  background: ${(p) =>
    p.$url ? `url(${p.$url}) center ${p.$focalY}% / cover no-repeat` : "transparent"};
  position: relative;

  @media (max-width: 640px) {
    height: 140px;
  }
`;

const BannerGradient = styled.div<{ $tier: Tier }>`
  position: absolute;
  inset: 0;
  background: ${(p) =>
    p.$tier === "tier2"
      ? `linear-gradient(135deg, ${LOUNGE_COLORS.tier2}44 0%, ${LOUNGE_COLORS.tier1}44 100%)`
      : p.$tier === "tier1"
        ? `linear-gradient(135deg, ${LOUNGE_COLORS.tier1}44 0%, color-mix(in srgb, var(--lilac) 20%, transparent) 100%)`
        : `linear-gradient(135deg, rgba(107, 114, 128, 0.3) 0%, rgba(55, 65, 81, 0.3) 100%)`};
`;

const BannerOverlay = styled.div`
  position: absolute;
  inset: 0;
  background: linear-gradient(to top, color-mix(in srgb, var(--bg) 95%, transparent) 0%, transparent 60%);
`;

const BannerEditButton = styled.button`
  position: absolute;
  bottom: 12px;
  right: 12px;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  background: rgba(0, 0, 0, 0.5);
  backdrop-filter: blur(8px);
  border: 1px solid var(--hairline-strong);
  border-radius: var(--r-sm);
  color: var(--ink-muted);
  cursor: pointer;
  transition: all 0.15s var(--ease-silk);
  z-index: 2;

  &:hover:not(:disabled) {
    background: rgba(0, 0, 0, 0.7);
    border-color: var(--hairline-strong);
    color: var(--ink);
  }

  &:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;

// ── Avatar ──

const AvatarWrapper = styled.div`
  margin-top: -52px;
  position: relative;
  z-index: 1;

  @media (max-width: 640px) {
    margin-top: -42px;
  }
`;

const Avatar = styled.img`
  width: 104px;
  height: 104px;
  border-radius: 50%;
  border: 4px solid var(--bg);
  background: rgba(20, 11, 23, 0.85);
  object-fit: cover;

  @media (max-width: 640px) {
    width: 80px;
    height: 80px;
  }
`;

// ── Profile Info ──

const ProfileInfo = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 12px 24px 0;
  max-width: 600px;
  width: 100%;
`;

const NameRow = styled.div`
  display: flex;
  align-items: center;
  gap: 0.5rem;
  flex-wrap: wrap;
  justify-content: center;
`;

const DisplayName = styled.h1<{ $color: string }>`
  font-size: 1.5rem;
  font-weight: 700;
  color: ${(p) => p.$color};
  margin: 0;
`;

const StaffBadge = styled.span`
  padding: 2px 8px;
  font-size: 0.6rem;
  font-family: var(--font-display);
  background: linear-gradient(135deg, ${LOUNGE_COLORS.tier1}, ${LOUNGE_COLORS.tier2});
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
`;

const UsernameRow = styled.div`
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 0.85rem;
  color: var(--ink-faint);
  margin: 0.25rem 0 0.75rem;
`;

const Dot = styled.span`
  width: 3px;
  height: 3px;
  border-radius: 50%;
  background: var(--hairline-strong);
`;

const BadgesLine = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: center;
  margin-bottom: 0.75rem;
`;

const Bio = styled.p`
  font-size: 0.9rem;
  color: var(--ink-muted);
  line-height: 1.5;
  margin: 0 0 0.75rem;
  max-width: 480px;
`;

// ── Links Section ──

const LinksSection = styled.section`
  width: 100%;
  max-width: 600px;
  padding: 20px 24px 0;
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const LinksStack = styled.div`
  display: flex;
  flex-direction: column;
  gap: 10px;
`;

const EditLinksButton = styled.button`
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  width: 100%;
  padding: 12px;
  background: color-mix(in srgb, var(--ink) 4%, transparent);
  border: 1px dashed var(--hairline-strong);
  border-radius: var(--r-sm);
  color: var(--ink-muted);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s var(--ease-silk);

  &:hover {
    background: color-mix(in srgb, var(--lilac) 12%, transparent);
    border-color: color-mix(in srgb, var(--lilac) 40%, transparent);
    color: var(--lilac);
  }
`;

// ── Contributions ──

const ContributionsSection = styled.section`
  width: 100%;
  max-width: 600px;
  padding: 16px 24px 0;
`;

const ContributionsButton = styled.button`
  display: flex;
  align-items: center;
  gap: 10px;
  width: 100%;
  padding: 14px 20px;
  background: color-mix(in srgb, var(--ink) 4%, transparent);
  border: 1px solid var(--hairline);
  border-radius: var(--r-sm);
  color: var(--ink-muted);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: all 0.15s var(--ease-silk);

  &:hover {
    background: color-mix(in srgb, var(--lilac) 12%, transparent);
    border-color: color-mix(in srgb, var(--lilac) 40%, transparent);
    color: var(--lilac);
  }

  svg {
    color: var(--lilac);
  }
`;

const BottomSpacer = styled.div`
  padding: 2rem 0;
`;
