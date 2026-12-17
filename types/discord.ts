export interface DiscordWidget {
  id: string;
  name: string;
  instant_invite: string;
  channels: Array<{
    id: string;
    name: string;
    position: number;
  }>;
  members: Array<{
    id: string;
    username: string;
    discriminator: string;
    avatar: string | null;
    status: string;
    avatar_url: string;
  }>;
  presence_count: number;
}

/**
 * What the signed-in home's community widget renders: the online count and a
 * few avatars. The full widget carries every online member (up to 100), which
 * would otherwise be serialized into the homepage for every visitor.
 */
export interface DiscordWidgetSummary {
  presence_count: number;
  member_count: number;
  members: Array<Pick<DiscordWidget["members"][number], "id" | "username" | "avatar_url">>;
}
