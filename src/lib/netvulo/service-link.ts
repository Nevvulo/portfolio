// Whether a signed-in user can link a Super Legend service, answered from our
// own users table. nev.so is the directory of linked accounts, so there is no
// one else to ask. (This used to post the user id to an unauthenticated
// netvulo endpoint, which then asked Clerk.)

export interface LinkableAccounts {
  discordId: string | null;
  fluxerId: string | null;
  robloxUserId: string | null;
  robloxUsername: string | null;
}

export interface ServiceLinkResult {
  linked: boolean;
  serviceUserId?: string;
  serviceUsername?: string;
  error?: string;
}

/** Returns null for a service that has no linking. */
export function resolveServiceLink(
  slug: string,
  accounts: LinkableAccounts | null | undefined,
): ServiceLinkResult | null {
  switch (slug) {
    case "golfquest":
      if (accounts?.robloxUserId) {
        return {
          linked: true,
          serviceUserId: accounts.robloxUserId,
          serviceUsername: accounts.robloxUsername ?? undefined,
        };
      }
      return {
        linked: false,
        error: "Roblox account not linked. Link your Roblox account to connect with GolfQuest.",
      };
    case "nevi": {
      const id = accounts?.discordId ?? accounts?.fluxerId;
      if (id) return { linked: true, serviceUserId: id };
      return {
        linked: false,
        error: "No Discord or Fluxer account linked. Link one to connect with Nevi.",
      };
    }
    default:
      return null;
  }
}
