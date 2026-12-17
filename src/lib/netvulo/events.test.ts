import { afterEach, describe, expect, test } from "bun:test";
import { isInventoryEventType, netvuloBaseUrl, publishInventoryEvent } from "./events";

afterEach(() => {
  for (const name of ["NETVULO_SERVICE_TOKEN", "NETVULO_URL", "NETVULO_API_URL"])
    delete process.env[name];
});

describe("isInventoryEventType", () => {
  test("only the five inventory events", () => {
    expect(isInventoryEventType("LOOTBOX_OPENED")).toBe(true);
    expect(isInventoryEventType("DISCORD_DISPATCH")).toBe(false);
    expect(isInventoryEventType("GUILD_SETTINGS_UPDATE")).toBe(false);
    expect(isInventoryEventType("lootbox_opened")).toBe(false);
    expect(isInventoryEventType(undefined)).toBe(false);
  });
});

describe("publishInventoryEvent", () => {
  test("sends nothing without a service token", async () => {
    let called = false;
    const result = await publishInventoryEvent("ITEM_USED", {}, (async () => {
      called = true;
      return new Response("{}");
    }) as unknown as typeof fetch);
    expect(result).toEqual({ ok: false, reason: "not_configured" });
    expect(called).toBe(false);
  });

  test("posts to the scoped route as a service, never with an admin key", async () => {
    process.env.NETVULO_SERVICE_TOKEN = "service-token";
    process.env.NETVULO_API_URL = "http://netvulo:7778/";
    const calls: { url: string; init: RequestInit }[] = [];
    const result = await publishInventoryEvent("INVENTORY_ITEM_GRANTED", { itemId: 1 }, (async (
      url: string,
      init: RequestInit,
    ) => {
      calls.push({ url, init });
      return new Response("{}");
    }) as unknown as typeof fetch);

    expect(result).toEqual({ ok: true });
    expect(calls[0]?.url).toBe("http://netvulo:7778/api/v1/events/inventory");
    const headers = (calls[0]?.init.headers ?? {}) as Record<string, string>;
    expect(headers.Authorization).toBe("Bearer service-token");
    expect(Object.keys(headers).map((h) => h.toLowerCase())).not.toContain("x-api-key");
    expect(JSON.parse(calls[0]?.init.body as string)).toEqual({
      event_type: "INVENTORY_ITEM_GRANTED",
      data: { itemId: 1 },
    });
  });

  test("reports a refusal and an outage without throwing", async () => {
    process.env.NETVULO_SERVICE_TOKEN = "service-token";
    expect(
      await publishInventoryEvent(
        "ITEM_USED",
        {},
        (async () => new Response("no", { status: 403 })) as unknown as typeof fetch,
      ),
    ).toEqual({ ok: false, reason: "rejected", status: 403 });
    expect(
      await publishInventoryEvent("ITEM_USED", {}, (async () => {
        throw new Error("down");
      }) as unknown as typeof fetch),
    ).toEqual({ ok: false, reason: "unreachable" });
  });
});

describe("netvuloBaseUrl", () => {
  test("defaults to nev.so's netvulo", () => {
    expect(netvuloBaseUrl()).toBe("https://net.nev.so");
  });

  test("NETVULO_URL wins over the older NETVULO_API_URL, trailing slash trimmed", () => {
    process.env.NETVULO_API_URL = "https://old.example.com";
    process.env.NETVULO_URL = "https://net.example.com/";
    expect(netvuloBaseUrl()).toBe("https://net.example.com");
  });
});
