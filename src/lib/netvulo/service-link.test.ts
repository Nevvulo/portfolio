import { describe, expect, test } from "bun:test";
import { resolveServiceLink } from "./service-link";

const none = { discordId: null, fluxerId: null, robloxUserId: null, robloxUsername: null };

describe("resolveServiceLink", () => {
  test("golfquest needs a linked Roblox account", () => {
    expect(
      resolveServiceLink("golfquest", { ...none, robloxUserId: "123", robloxUsername: "golfer" }),
    ).toEqual({
      linked: true,
      serviceUserId: "123",
      serviceUsername: "golfer",
    });
    expect(resolveServiceLink("golfquest", { ...none, discordId: "1" })?.linked).toBe(false);
    expect(resolveServiceLink("golfquest", null)?.linked).toBe(false);
  });

  test("nevi takes Discord first, then Fluxer", () => {
    expect(
      resolveServiceLink("nevi", { ...none, discordId: "1", fluxerId: "2" })?.serviceUserId,
    ).toBe("1");
    expect(resolveServiceLink("nevi", { ...none, fluxerId: "2" })?.serviceUserId).toBe("2");
    expect(resolveServiceLink("nevi", none)?.linked).toBe(false);
  });

  test("unknown services have no linking", () => {
    expect(resolveServiceLink("anything-else", { ...none, robloxUserId: "123" })).toBeNull();
    expect(resolveServiceLink("../golfquest", none)).toBeNull();
  });
});
