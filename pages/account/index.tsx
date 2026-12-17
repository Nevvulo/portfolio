import { useMutation, useQuery as useRQ } from "@tanstack/react-query";
import { Box, Sparkles } from "lucide-react";
import Head from "next/head";
import Link from "next/link";
import { useEffect, useState } from "react";
import styled from "styled-components";
import { getMyInventory, getMyLootboxes } from "@/src/db/client/inventory";
import { getMeForProfile, updateShowOnCredits } from "@/src/db/client/profile";
import { signInUrl, useAuth, useUser } from "@/src/lib/auth";
import { SupporterBadges } from "../../components/badges/supporter-badges";
import { SimpleNavbar } from "../../components/navbar/simple";
import { InventoryItemCard } from "../../components/vault/InventoryItemCard";
import { ItemDetailModal } from "../../components/vault/ItemDetailModal";
import { LootboxCard } from "../../components/vault/LootboxCard";
import { LootboxOpenModal } from "../../components/vault/LootboxOpenModal";
import { RARITY_COLORS, type Rarity } from "../../constants/rarity";
import { useSupporterStatus } from "../../hooks/useSupporterStatus";

/** Linked-account state from the `users` row, via GET /api/me. */
type InventoryEntry = NonNullable<Awaited<ReturnType<typeof getMyInventory>>>[number];
type Lootbox = NonNullable<Awaited<ReturnType<typeof getMyLootboxes>>>[number];

interface MeConnections {
  connections?: {
    discord: { id: string; username: string | null } | null;
    twitch: { username: string } | null;
    roblox: { id: string; username: string | null } | null;
    fluxer: { id: string } | null;
  };
}

const PLAN_NAMES: Record<string, string> = {
  super_legend: "Super Legend",
  super_legend_2: "Super Legend II",
};

export default function AccountPage() {
  const { isLoaded, isSignedIn, user } = useUser();
  const { signOut } = useAuth();
  const {
    status: supporterStatus,
    isSyncing: badgeSyncing,
    syncStatus: syncBadges,
    hasBadges,
    syncError: badgeSyncError,
  } = useSupporterStatus();
  const [syncStatus, setSyncStatus] = useState<"idle" | "syncing" | "success" | "error">("idle");
  const [syncError, setSyncError] = useState<string | null>(null);
  const [billingOpening, setBillingOpening] = useState(false);
  const [billingError, setBillingError] = useState<string | null>(null);

  // Connections live on the users row, not on the login identity
  const { data: me } = useRQ({
    queryKey: ["me"],
    queryFn: async (): Promise<MeConnections | null> => {
      const res = await fetch("/api/me");
      return res.ok ? res.json() : null;
    },
    enabled: !!isSignedIn,
    staleTime: 60_000,
  });

  // User data for credits settings
  const { data: meData } = useRQ({
    queryKey: ["user", "me", "profile"],
    queryFn: () => getMeForProfile(),
    enabled: !!isSignedIn,
  });
  const updateShowOnCreditsMutation = useMutation({
    mutationFn: (showOnCredits: boolean) => updateShowOnCredits(showOnCredits),
  });
  const [creditsToggleSaving, setCreditsToggleSaving] = useState(false);

  // Inventory data
  const { data: inventory } = useRQ({
    queryKey: ["inventory", "mine"],
    queryFn: () => getMyInventory(),
    enabled: !!isSignedIn,
  });
  const { data: lootboxes } = useRQ({
    queryKey: ["lootboxes", "mine", "unopened"],
    queryFn: () => getMyLootboxes(false),
    enabled: !!isSignedIn,
  });
  const [selectedEntry, setSelectedEntry] = useState<InventoryEntry | null>(null);
  const [selectedLootbox, setSelectedLootbox] = useState<Lootbox | null>(null);
  const [inventoryFilter, setInventoryFilter] = useState<string>("all");

  useEffect(() => {
    if (isLoaded && !isSignedIn) {
      window.location.assign(signInUrl("/account"));
    }
  }, [isLoaded, isSignedIn]);

  if (!isLoaded) {
    return (
      <AccountView>
        <SimpleNavbar backRoute="/" />
        <LoadingContainer>Loading...</LoadingContainer>
      </AccountView>
    );
  }

  if (!isSignedIn || !user) {
    return null;
  }

  const discordAccount = me?.connections?.discord ?? null;
  const twitchAccount = me?.connections?.twitch ?? null;
  const fluxerAccount = me?.connections?.fluxer ?? null;
  const robloxAccount = me?.connections?.roblox ?? null;

  const handleSyncDiscordRole = async () => {
    setSyncStatus("syncing");
    setSyncError(null);

    try {
      // The server reads the plan from your account; nothing to send.
      const res = await fetch("/api/discord/roles", { method: "POST" });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || "Failed to sync role");
      }

      setSyncStatus("success");
      setTimeout(() => setSyncStatus("idle"), 3000);
    } catch (error) {
      setSyncStatus("error");
      setSyncError(error instanceof Error ? error.message : "Failed to sync role");
      setTimeout(() => {
        setSyncStatus("idle");
        setSyncError(null);
      }, 5000);
    }
  };

  const handleManageBilling = async () => {
    setBillingOpening(true);
    setBillingError(null);
    try {
      const res = await fetch("/api/stripe/portal?returnTo=/account", { method: "POST" });
      if (res.status === 404) {
        setBillingError("No billing account yet.");
        setBillingOpening(false);
        return;
      }
      const data = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
      if (!res.ok || !data.url) throw new Error(data.error || "Could not open billing");
      window.location.assign(data.url);
    } catch (error) {
      setBillingError(error instanceof Error ? error.message : "Could not open billing");
      setBillingOpening(false);
    }
  };

  // Format next payment date
  const formatDate = (date: Date | string | undefined | null) => {
    if (!date) return null;
    return new Date(date).toLocaleDateString("en-AU", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  const handleCreditsToggle = async () => {
    if (!meData) return;
    setCreditsToggleSaving(true);
    try {
      await updateShowOnCreditsMutation.mutateAsync(!meData.showOnCredits);
    } catch (error) {
      console.error("Failed to update credits preference:", error);
    } finally {
      setCreditsToggleSaving(false);
    }
  };

  const plan = supporterStatus?.clerkPlan ?? null;
  const planStatus = supporterStatus?.clerkPlanStatus ?? null;
  const billing = supporterStatus?.billing ?? null;
  const hasPlan = Boolean(plan && planStatus && planStatus !== "canceled");
  const canManageBilling = Boolean(billing?.hasBillingAccount);

  const hasLootboxes = lootboxes && lootboxes.length > 0;
  const hasInventory = inventory && inventory.length > 0;
  const filteredInventory = inventory?.filter((entry) => {
    if (inventoryFilter === "all") return true;
    return entry.item.rarity === inventoryFilter || entry.item.type === inventoryFilter;
  });

  return (
    <AccountView>
      <SimpleNavbar backRoute="/" />

      <ContentContainer>
        <PageTitle>account</PageTitle>

        <Section>
          <SectionTitle>Profile</SectionTitle>
          <ProfileCard>
            <ProfileInfo>
              {user.imageUrl ? (
                <Avatar
                  src={user.imageUrl}
                  alt={user.fullName || "User"}
                  referrerPolicy="no-referrer"
                />
              ) : null}
              <ProfileDetails>
                <ProfileName>{user.fullName || user.username || "User"}</ProfileName>
                {user.email && <ProfileEmail>Signed in as {user.email}</ProfileEmail>}
              </ProfileDetails>
            </ProfileInfo>
          </ProfileCard>
        </Section>

        {(hasLootboxes || hasInventory) && (
          <Section>
            <SectionTitle>Your Items</SectionTitle>
            <SectionDescription>
              Items and loot collected from supporting and engaging.
            </SectionDescription>

            {hasLootboxes && (
              <ItemsCard style={{ marginBottom: "1rem" }}>
                <ItemsSectionLabel>
                  <Box size={16} /> Legend Loot
                  <ItemCount>{lootboxes.length} unopened</ItemCount>
                </ItemsSectionLabel>
                <CompactLootboxRow>
                  {lootboxes.map((box) => (
                    <LootboxCard
                      key={box.id}
                      lootbox={box}
                      onClick={() => setSelectedLootbox(box)}
                    />
                  ))}
                </CompactLootboxRow>
              </ItemsCard>
            )}

            {hasInventory && (
              <ItemsCard>
                <ItemsSectionLabel>
                  <Sparkles size={16} /> Inventory
                  <ItemCount>{inventory.length} items</ItemCount>
                </ItemsSectionLabel>
                <CompactFilterBar>
                  <CompactFilterChip
                    $active={inventoryFilter === "all"}
                    onClick={() => setInventoryFilter("all")}
                  >
                    All
                  </CompactFilterChip>
                  {["common", "uncommon", "rare", "epic", "legendary"].map((r) => {
                    const config = RARITY_COLORS[r as Rarity];
                    return (
                      <CompactFilterChip
                        key={r}
                        $active={inventoryFilter === r}
                        $color={config.color}
                        onClick={() => setInventoryFilter(r)}
                      >
                        {config.label}
                      </CompactFilterChip>
                    );
                  })}
                </CompactFilterBar>
                <CompactInventoryGrid>
                  {filteredInventory?.map((entry) => (
                    <InventoryItemCard
                      key={entry.id}
                      item={entry.item}
                      quantity={entry.quantity}
                      isUsed={entry.isUsed}
                      onClick={() => setSelectedEntry(entry)}
                    />
                  ))}
                  {filteredInventory?.length === 0 && (
                    <CompactEmptyFilter>No items match this filter</CompactEmptyFilter>
                  )}
                </CompactInventoryGrid>
              </ItemsCard>
            )}
          </Section>
        )}

        <Section>
          <SectionTitle>Connected Accounts</SectionTitle>
          <SectionDescription>
            Accounts linked to your profile. Linking new accounts from here is coming soon.
          </SectionDescription>
          <ConnectionsGrid>
            <ConnectionCard $connected={!!discordAccount}>
              <ConnectionIcon>
                <DiscordIcon />
              </ConnectionIcon>
              <ConnectionInfo>
                <ConnectionName>Discord</ConnectionName>
                {discordAccount ? (
                  <>
                    <ConnectionStatus $connected>
                      Connected as {discordAccount.username || discordAccount.id}
                    </ConnectionStatus>
                    {syncError && <SyncError>{syncError}</SyncError>}
                  </>
                ) : (
                  <ConnectionStatus>Not connected</ConnectionStatus>
                )}
              </ConnectionInfo>
              {discordAccount ? (
                <SyncButton
                  onClick={handleSyncDiscordRole}
                  disabled={syncStatus === "syncing"}
                  $status={syncStatus}
                >
                  {syncStatus === "syncing"
                    ? "Syncing..."
                    : syncStatus === "success"
                      ? "Synced!"
                      : syncStatus === "error"
                        ? "Failed"
                        : "Sync Role"}
                </SyncButton>
              ) : (
                <NotAvailable>Not available yet</NotAvailable>
              )}
            </ConnectionCard>

            <ConnectionCard $connected={!!twitchAccount}>
              <ConnectionIcon>
                <TwitchIcon />
              </ConnectionIcon>
              <ConnectionInfo>
                <ConnectionName>Twitch</ConnectionName>
                {twitchAccount ? (
                  <ConnectionStatus $connected>
                    Connected as {twitchAccount.username}
                  </ConnectionStatus>
                ) : (
                  <ConnectionStatus>Not connected</ConnectionStatus>
                )}
              </ConnectionInfo>
              {!twitchAccount && <NotAvailable>Not available yet</NotAvailable>}
            </ConnectionCard>

            <ConnectionCard $connected={!!fluxerAccount}>
              <ConnectionIcon>
                <FluxerIcon />
              </ConnectionIcon>
              <ConnectionInfo>
                <ConnectionName>Fluxer</ConnectionName>
                {fluxerAccount ? (
                  <ConnectionStatus $connected>Connected</ConnectionStatus>
                ) : (
                  <ConnectionStatus>Not connected</ConnectionStatus>
                )}
              </ConnectionInfo>
              {!fluxerAccount && <NotAvailable>Not available yet</NotAvailable>}
            </ConnectionCard>

            <ConnectionCard $connected={!!robloxAccount}>
              <ConnectionIcon>
                <RobloxIcon />
              </ConnectionIcon>
              <ConnectionInfo>
                <ConnectionName>Roblox</ConnectionName>
                {robloxAccount ? (
                  <ConnectionStatus $connected>
                    Connected as {robloxAccount.username || robloxAccount.id}
                  </ConnectionStatus>
                ) : (
                  <ConnectionStatus>Not connected</ConnectionStatus>
                )}
              </ConnectionInfo>
              {!robloxAccount && <NotAvailable>Not available yet</NotAvailable>}
            </ConnectionCard>
          </ConnectionsGrid>
        </Section>

        <Section>
          <SectionTitle>Your Badges</SectionTitle>
          <SectionDescription>
            Badges earned from supporting the channel and server.
          </SectionDescription>
          <BadgesCard>
            {hasBadges ? (
              <SupporterBadges direction="row" showLabels size="medium" />
            ) : (
              <NoBadgesMessage>
                Connect your Twitch or Discord account and subscribe/boost to earn badges!
              </NoBadgesMessage>
            )}
            <BadgesActions>
              <SyncBadgesButton onClick={syncBadges} disabled={badgeSyncing}>
                {badgeSyncing ? "Syncing..." : "Refresh Badges"}
              </SyncBadgesButton>
              {supporterStatus?.lastSyncedAt && (
                <LastSynced>Last synced: {formatDate(supporterStatus.lastSyncedAt)}</LastSynced>
              )}
            </BadgesActions>
            {badgeSyncError && <SyncError>{badgeSyncError}</SyncError>}
          </BadgesCard>
        </Section>

        {hasBadges && (
          <Section>
            <SectionTitle>Privacy Settings</SectionTitle>
            <SectionDescription>
              Control how your profile appears to others on the site.
            </SectionDescription>
            <SettingsCard>
              <SettingRow>
                <SettingInfo>
                  <SettingLabel>Show on credits page</SettingLabel>
                  <SettingDescription>
                    Display your profile on the <CreditsLink href="/credits">/credits</CreditsLink>{" "}
                    page to show your support
                  </SettingDescription>
                </SettingInfo>
                <ToggleSwitch
                  $enabled={meData?.showOnCredits ?? false}
                  $disabled={!meData || creditsToggleSaving}
                  onClick={handleCreditsToggle}
                >
                  <ToggleKnob $enabled={meData?.showOnCredits ?? false} />
                </ToggleSwitch>
              </SettingRow>
            </SettingsCard>
          </Section>
        )}

        {(hasPlan || canManageBilling) && (
          <Section>
            <SectionTitle>Subscription</SectionTitle>
            <SupporterCard $hasSubscription={hasPlan}>
              <SupporterIcon>
                <StarIcon />
              </SupporterIcon>
              <SupporterInfo>
                <SupporterTitle>{(plan && PLAN_NAMES[plan]) || "Supporter"}</SupporterTitle>
                <SupporterDescription>
                  {hasPlan
                    ? "Thanks for supporting! You have access to exclusive features."
                    : "No active plan. Your billing history is still available."}
                </SupporterDescription>
                <SubscriptionMeta>
                  {planStatus && (
                    <SubscriptionStatus $status={planStatus}>{planStatus}</SubscriptionStatus>
                  )}
                  {billing?.currentPeriodEnd && billing.period !== "lifetime" && (
                    <NextPayment>
                      {billing.cancelAtPeriodEnd ? "Ends" : "Renews"}:{" "}
                      {formatDate(billing.currentPeriodEnd)}
                    </NextPayment>
                  )}
                </SubscriptionMeta>
                {billingError && <SyncError>{billingError}</SyncError>}
              </SupporterInfo>
              {canManageBilling ? (
                <ManageBillingButton
                  type="button"
                  onClick={handleManageBilling}
                  disabled={billingOpening}
                >
                  {billingOpening ? "Opening..." : "Manage billing"}
                </ManageBillingButton>
              ) : (
                <SupporterLink href="/support">Manage</SupporterLink>
              )}
            </SupporterCard>
          </Section>
        )}

        <SignOutButton onClick={() => void signOut()}>Sign Out</SignOutButton>
      </ContentContainer>

      {selectedEntry && (
        <ItemDetailModal entry={selectedEntry} onClose={() => setSelectedEntry(null)} />
      )}
      {selectedLootbox && (
        <LootboxOpenModal
          lootbox={selectedLootbox}
          onClose={() => setSelectedLootbox(null)}
          onOpened={() => setSelectedLootbox(null)}
        />
      )}

      <Head>
        <title>Account | Nevulo</title>
        <meta name="description" content="Manage your Nevulo account" />
        <meta name="robots" content="noindex, nofollow" key="robots" />
      </Head>
    </AccountView>
  );
}

const NotAvailable = styled.span`
  font-family: var(--font-mono);
  font-size: 11px;
  color: ${(props) => props.theme.contrast};
  opacity: 0.55;
  white-space: nowrap;
`;

const ManageBillingButton = styled.button`
  background: color-mix(in srgb, var(--lilac) 20%, transparent);
  border: 1.5px solid color-mix(in srgb, var(--lilac) 40%, transparent);
  color: ${(props) => props.theme.contrast};
  padding: 10px 20px;
  border-radius: var(--r-xs);
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s var(--ease-silk);

  &:hover:not(:disabled) {
    background: color-mix(in srgb, var(--lilac) 30%, transparent);
    border-color: color-mix(in srgb, var(--lilac) 60%, transparent);
  }

  &:disabled {
    opacity: 0.7;
    cursor: wait;
  }
`;

// Styled components
const AccountView = styled.div`
  display: flex;
  flex-direction: column;
  min-height: 100vh;
  /* no background of its own: the site veil shows through */
  padding-bottom: 4rem;
`;

const LoadingContainer = styled.div`
  flex: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  font-family: var(--font-sans);
  color: ${(props) => props.theme.contrast};
`;

const ContentContainer = styled.div`
  max-width: 800px;
  margin: 0 auto;
  padding: 2rem 1rem;
  width: 100%;
`;

const PageTitle = styled.h1`
  font-family: var(--font-display);
  font-weight: 400;
  font-size: clamp(32px, 5vw, 48px);
  color: ${(props) => props.theme.contrast};
  margin: 0 0 2rem 0;
  letter-spacing: -1px;
`;

const Section = styled.section`
  margin-bottom: 2.5rem;
`;

const SectionTitle = styled.h2`
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: 20px;
  color: ${(props) => props.theme.contrast};
  margin: 0 0 0.5rem 0;
`;

const SectionDescription = styled.p`
  font-family: var(--font-sans);
  font-size: 14px;
  color: ${(props) => props.theme.contrast};
  opacity: 0.7;
  margin: 0 0 1rem 0;
`;

const ProfileCard = styled.div`
  background: ${(props) => props.theme.postBackground};
  border: 1px solid color-mix(in srgb, var(--lilac) 20%, transparent);
  border-radius: var(--r-sm);
  padding: 1.5rem;
`;

const ProfileInfo = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
`;

const Avatar = styled.img`
  width: 64px;
  height: 64px;
  border-radius: 50%;
  border: 2px solid color-mix(in srgb, var(--lilac) 30%, transparent);
`;

const ProfileDetails = styled.div``;

const ProfileName = styled.div`
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: 18px;
  color: ${(props) => props.theme.contrast};
`;

const ProfileEmail = styled.div`
  font-family: var(--font-sans);
  font-size: 14px;
  color: ${(props) => props.theme.contrast};
  opacity: 0.8;
`;

const ConnectionsGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 1rem;
`;

const ConnectionCard = styled.div<{ $connected?: boolean }>`
  background: ${(props) => props.theme.postBackground};
  border: 1.5px solid
    ${(props) => (props.$connected ? "color-mix(in srgb, var(--lilac) 50%, transparent)" : "color-mix(in srgb, var(--lilac) 20%, transparent)")};
  border-radius: var(--r-sm);
  padding: 1.25rem;
  display: flex;
  align-items: center;
  gap: 1rem;
  transition: all 0.2s var(--ease-silk);

  &:hover {
    border-color: color-mix(in srgb, var(--lilac) 40%, transparent);
  }
`;

const ConnectionIcon = styled.div`
  width: 40px;
  height: 40px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const ConnectionInfo = styled.div`
  flex: 1;
`;

const ConnectionName = styled.div`
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: 16px;
  color: ${(props) => props.theme.contrast};
`;

const ConnectionStatus = styled.div<{ $connected?: boolean }>`
  font-family: var(--font-sans);
  font-size: 13px;
  color: ${(props) => (props.$connected ? "var(--lilac)" : props.theme.contrast)};
  opacity: ${(props) => (props.$connected ? 1 : 0.7)};
`;

const SyncButton = styled.button<{ $status?: string }>`
  background: ${(props) =>
    props.$status === "success"
      ? "rgba(34, 197, 94, 0.2)"
      : props.$status === "error"
        ? "color-mix(in srgb, var(--danger) 20%, transparent)"
        : "rgba(88, 101, 242, 0.2)"};
  border: 1.5px solid
    ${(props) =>
      props.$status === "success"
        ? "rgba(34, 197, 94, 0.4)"
        : props.$status === "error"
          ? "color-mix(in srgb, var(--danger) 40%, transparent)"
          : "rgba(88, 101, 242, 0.4)"};
  color: ${(props) =>
    props.$status === "success" ? "#22c55e" : props.$status === "error" ? "#ef4444" : "#5865F2"};
  padding: 8px 16px;
  border-radius: var(--r-xs);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s var(--ease-silk);

  &:hover:not(:disabled) {
    background: rgba(88, 101, 242, 0.3);
    border-color: rgba(88, 101, 242, 0.6);
  }

  &:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }
`;

const SyncError = styled.div`
  font-family: var(--font-sans);
  font-size: 11px;
  color: var(--danger);
  margin-top: 4px;
`;

const SupporterCard = styled.div<{ $hasSubscription?: boolean }>`
  background: ${(props) => props.theme.postBackground};
  border: 1.5px solid
    ${(props) => (props.$hasSubscription ? "color-mix(in srgb, var(--lilac) 50%, transparent)" : "color-mix(in srgb, var(--lilac) 20%, transparent)")};
  border-radius: var(--r-sm);
  padding: 1.5rem;
  display: flex;
  align-items: center;
  gap: 1rem;

  @media (max-width: 768px) {
    flex-direction: column;
    text-align: center;
  }
`;

const SupporterIcon = styled.div`
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
`;

const SupporterInfo = styled.div`
  flex: 1;
`;

const SupporterTitle = styled.div`
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: 16px;
  color: ${(props) => props.theme.contrast};
`;

const SupporterDescription = styled.div`
  font-family: var(--font-sans);
  font-size: 14px;
  color: ${(props) => props.theme.contrast};
  opacity: 0.8;
  margin-top: 2px;
`;

const SubscriptionMeta = styled.div`
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 8px;
  flex-wrap: wrap;
`;

const SubscriptionStatus = styled.span<{ $status?: string }>`
  font-family: var(--font-mono);
  font-size: 11px;
  text-transform: uppercase;
  letter-spacing: 1px;
  padding: 4px 8px;
  border-radius: var(--r-xs);
  background: ${(props) =>
    props.$status === "active"
      ? "rgba(34, 197, 94, 0.2)"
      : props.$status === "past_due"
        ? "rgba(251, 191, 36, 0.2)"
        : "color-mix(in srgb, var(--lilac) 20%, transparent)"};
  color: ${(props) =>
    props.$status === "active"
      ? "#22c55e"
      : props.$status === "past_due"
        ? "#fbbf24"
        : "var(--lilac)"};
`;

const NextPayment = styled.span`
  font-family: var(--font-sans);
  font-size: 12px;
  color: ${(props) => props.theme.contrast};
  opacity: 0.6;
`;

const SupporterLink = styled(Link)`
  background: color-mix(in srgb, var(--lilac) 20%, transparent);
  border: 1.5px solid color-mix(in srgb, var(--lilac) 40%, transparent);
  color: ${(props) => props.theme.contrast};
  padding: 10px 20px;
  border-radius: var(--r-xs);
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 600;
  text-decoration: none;
  transition: all 0.2s var(--ease-silk);

  &:hover {
    background: color-mix(in srgb, var(--lilac) 30%, transparent);
    border-color: color-mix(in srgb, var(--lilac) 60%, transparent);
  }
`;

const SignOutButton = styled.button`
  width: 100%;
  background: rgba(200, 50, 50, 0.2);
  border: 1.5px solid rgba(200, 50, 50, 0.4);
  color: var(--danger);
  padding: 12px 24px;
  border-radius: var(--r-xs);
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
  transition: all 0.2s var(--ease-silk);
  margin-top: 2rem;

  &:hover {
    background: rgba(200, 50, 50, 0.3);
    border-color: rgba(200, 50, 50, 0.6);
  }
`;

// SVG Icons
const DiscordIcon = () => (
  <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="#5865F2">
    <path d="M20.317 4.37a19.791 19.791 0 0 0-4.885-1.515.074.074 0 0 0-.079.037c-.21.375-.444.864-.608 1.25a18.27 18.27 0 0 0-5.487 0 12.64 12.64 0 0 0-.617-1.25.077.077 0 0 0-.079-.037A19.736 19.736 0 0 0 3.677 4.37a.07.07 0 0 0-.032.027C.533 9.046-.32 13.58.099 18.057a.082.082 0 0 0 .031.057 19.9 19.9 0 0 0 5.993 3.03.078.078 0 0 0 .084-.028 14.09 14.09 0 0 0 1.226-1.994.076.076 0 0 0-.041-.106 13.107 13.107 0 0 1-1.872-.892.077.077 0 0 1-.008-.128 10.2 10.2 0 0 0 .372-.292.074.074 0 0 1 .077-.01c3.928 1.793 8.18 1.793 12.062 0a.074.074 0 0 1 .078.01c.12.098.246.198.373.292a.077.077 0 0 1-.006.127 12.299 12.299 0 0 1-1.873.892.077.077 0 0 0-.041.107c.36.698.772 1.362 1.225 1.993a.076.076 0 0 0 .084.028 19.839 19.839 0 0 0 6.002-3.03.077.077 0 0 0 .032-.054c.5-5.177-.838-9.674-3.549-13.66a.061.061 0 0 0-.031-.03zM8.02 15.33c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.956-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.956 2.418-2.157 2.418zm7.975 0c-1.183 0-2.157-1.085-2.157-2.419 0-1.333.955-2.419 2.157-2.419 1.21 0 2.176 1.096 2.157 2.42 0 1.333-.946 2.418-2.157 2.418z" />
  </svg>
);

const StarIcon = () => (
  <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="#4f4dc1">
    <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
  </svg>
);

const TwitchIcon = () => (
  <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="#9147ff">
    <path d="M11.571 4.714h1.715v5.143H11.57zm4.715 0H18v5.143h-1.714zM6 0L1.714 4.286v15.428h5.143V24l4.286-4.286h3.428L22.286 12V0zm14.571 11.143l-3.428 3.428h-3.429l-3 3v-3H6.857V1.714h13.714Z" />
  </svg>
);

const FluxerIcon = () => (
  <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="none">
    <circle cx="12" cy="12" r="11" fill="#5865F2" />
    <path
      d="M6 9.5C8 7 10 7 12 9.5S16 12 18 9.5"
      stroke="white"
      strokeWidth="2.2"
      strokeLinecap="round"
      fill="none"
    />
    <path
      d="M6 14.5C8 12 10 12 12 14.5S16 17 18 14.5"
      stroke="white"
      strokeWidth="2.2"
      strokeLinecap="round"
      fill="none"
    />
  </svg>
);

const RobloxIcon = () => (
  <svg aria-hidden="true" width="32" height="32" viewBox="0 0 24 24" fill="#999">
    <path d="M5.164 2L2 18.836 18.836 22 22 5.164 5.164 2zM9.26 9.052l5.688 1.456-1.456 5.688-5.688-1.456L9.26 9.052z" />
  </svg>
);

// Badges section styled components
const BadgesCard = styled.div`
  background: ${(props) => props.theme.postBackground};
  border: 1.5px solid color-mix(in srgb, var(--lilac) 20%, transparent);
  border-radius: var(--r-sm);
  padding: 1.5rem;
  display: flex;
  flex-direction: column;
  gap: 1rem;
`;

const NoBadgesMessage = styled.p`
  font-family: var(--font-sans);
  font-size: 14px;
  color: ${(props) => props.theme.contrast};
  opacity: 0.7;
  margin: 0;
`;

const BadgesActions = styled.div`
  display: flex;
  align-items: center;
  gap: 1rem;
  flex-wrap: wrap;
`;

const SyncBadgesButton = styled.button`
  background: color-mix(in srgb, var(--lilac) 20%, transparent);
  border: 1.5px solid color-mix(in srgb, var(--lilac) 40%, transparent);
  color: ${(props) => props.theme.contrast};
  padding: 8px 16px;
  border-radius: var(--r-xs);
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  cursor: pointer;
  transition: all 0.2s var(--ease-silk);

  &:hover:not(:disabled) {
    background: color-mix(in srgb, var(--lilac) 30%, transparent);
    border-color: color-mix(in srgb, var(--lilac) 60%, transparent);
  }

  &:disabled {
    opacity: 0.7;
    cursor: not-allowed;
  }
`;

const LastSynced = styled.span`
  font-family: var(--font-sans);
  font-size: 12px;
  color: ${(props) => props.theme.contrast};
  opacity: 0.6;
`;

// Privacy Settings styled components
const SettingsCard = styled.div`
  background: ${(props) => props.theme.postBackground};
  border: 1.5px solid color-mix(in srgb, var(--lilac) 20%, transparent);
  border-radius: var(--r-sm);
  padding: 1.5rem;
`;

const SettingRow = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 1rem;
`;

const SettingInfo = styled.div`
  flex: 1;
`;

const SettingLabel = styled.div`
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: 15px;
  color: ${(props) => props.theme.contrast};
  margin-bottom: 4px;
`;

const SettingDescription = styled.div`
  font-family: var(--font-sans);
  font-size: 13px;
  color: ${(props) => props.theme.contrast};
  opacity: 0.7;
`;

const CreditsLink = styled(Link)`
  color: var(--lilac);
  text-decoration: none;
  font-weight: 600;

  &:hover {
    text-decoration: underline;
  }
`;

const ToggleSwitch = styled.button<{ $enabled: boolean; $disabled: boolean }>`
  width: 48px;
  height: 28px;
  border-radius: var(--r-md);
  background: ${(props) =>
    props.$enabled ? "linear-gradient(135deg, #4f4dc1, #6b69d6)" : "rgba(255, 255, 255, 0.1)"};
  border: 1.5px solid
    ${(props) => (props.$enabled ? "color-mix(in srgb, var(--lilac) 60%, transparent)" : "rgba(255, 255, 255, 0.2)")};
  padding: 2px;
  cursor: ${(props) => (props.$disabled ? "not-allowed" : "pointer")};
  opacity: ${(props) => (props.$disabled ? 0.5 : 1)};
  transition: all 0.2s var(--ease-silk);
  position: relative;
  flex-shrink: 0;

  &:hover:not(:disabled) {
    border-color: ${(props) =>
      props.$enabled
        ? "color-mix(in srgb, var(--lilac) 80%, transparent)"
        : "rgba(255, 255, 255, 0.4)"};
  }
`;

const ToggleKnob = styled.div<{ $enabled: boolean }>`
  width: 20px;
  height: 20px;
  border-radius: 50%;
  background: white;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
  transition: transform 0.2s var(--ease-silk);
  transform: translateX(${(props) => (props.$enabled ? "20px" : "0")});
`;

// Inventory styled components
const ItemsCard = styled.div`
  background: ${(props) => props.theme.postBackground};
  border: 1.5px solid color-mix(in srgb, var(--lilac) 20%, transparent);
  border-radius: var(--r-sm);
  padding: 1.25rem;
`;

const ItemsSectionLabel = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
  font-family: var(--font-sans);
  font-weight: 600;
  font-size: 15px;
  color: ${(props) => props.theme.contrast};
  margin-bottom: 12px;

  svg {
    opacity: 0.7;
  }
`;

const ItemCount = styled.span`
  font-size: 12px;
  font-weight: 500;
  opacity: 0.5;
  margin-left: auto;
`;

const CompactLootboxRow = styled.div`
  display: flex;
  gap: 12px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: thin;
`;

const CompactFilterBar = styled.div`
  display: flex;
  gap: 6px;
  margin-bottom: 12px;
  overflow-x: auto;
  padding-bottom: 4px;
  scrollbar-width: thin;
`;

const CompactFilterChip = styled.button<{ $active: boolean; $color?: string }>`
  padding: 4px 12px;
  background: ${(p) => (p.$active ? (p.$color ? `${p.$color}22` : "color-mix(in srgb, var(--lilac) 20%, transparent)") : "rgba(255, 255, 255, 0.05)")};
  border: 1px solid ${(p) => (p.$active ? p.$color || "color-mix(in srgb, var(--lilac) 40%, transparent)" : "rgba(255, 255, 255, 0.08)")};
  border-radius: var(--r-md);
  color: ${(p) => (p.$active ? p.$color || "var(--lilac)" : p.theme.contrast)};
  opacity: ${(p) => (p.$active ? 1 : 0.7)};
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 500;
  cursor: pointer;
  white-space: nowrap;
  transition: all 0.2s;

  &:hover {
    background: rgba(255, 255, 255, 0.08);
  }
`;

const CompactInventoryGrid = styled.div`
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(120px, 1fr));
  gap: 10px;
`;

const CompactEmptyFilter = styled.div`
  grid-column: 1 / -1;
  text-align: center;
  padding: 24px;
  color: ${(p) => p.theme.contrast};
  opacity: 0.5;
  font-family: var(--font-sans);
  font-size: 13px;
`;
