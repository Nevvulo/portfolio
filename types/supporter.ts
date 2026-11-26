export interface DiscordRole {
  id: string;
  name: string;
  color: number;
  position: number;
}

export interface SupporterStatus {
  // External platform badges
  twitchSubTier: 1 | 2 | 3 | null;
  discordBooster: boolean;
  discordHighestRole: DiscordRole | null;
  twitchUserId?: string;
  discordUserId?: string;

  // Paid plan (legacy "clerk" names kept; now backed by direct Stripe billing)
  clerkPlan: "super_legend" | "super_legend_2" | null;
  clerkPlanStatus: "active" | "past_due" | "canceled" | null;

  /** Stripe billing detail; absent from older cached (Redis) payloads */
  billing?: SupporterBilling | null;

  // Founder status (first 10 subscribers, permanent badge)
  // 1-10 = founder number, null = not a founder
  founderNumber: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8 | 9 | 10 | null;

  /** null until the first badge sync has run */
  lastSyncedAt: string | null;
}

export interface SupporterStatusResponse {
  status: SupporterStatus | null;
  needsSync: boolean;
}

export interface SupporterBilling {
  /** The user has a Stripe customer, so the billing portal can open */
  hasBillingAccount: boolean;
  /** Raw Stripe subscription status, or "none" */
  subscriptionStatus: string;
  /** Where the current plan comes from */
  source: "subscription" | "lifetime" | "manual" | null;
  period: "month" | "annual" | "lifetime" | null;
  /** ISO date the current paid period ends (subscriptions / dated manual grants) */
  currentPeriodEnd: string | null;
  cancelAtPeriodEnd: boolean;
  paymentMethod: { brand: string | null; last4: string | null } | null;
}
