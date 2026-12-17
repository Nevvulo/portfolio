/**
 * Seeds a fresh database with enough demo content to click around nev.so
 * locally: a creator account, technologies and roles, a few projects, some
 * software, published posts and an inventory item.
 *
 *   bun run db:push   # create the tables from src/db/schema.ts
 *   bun run db:seed   # this script
 *
 * Safe to re-run: everything is keyed by slug/key and existing rows are left
 * alone. It refuses to touch a database when NODE_ENV=production unless you
 * pass --force, because it's demo data, not a migration.
 *
 * Sign in with CREATOR_EMAIL to take over the seeded creator account (it owns
 * the seeded posts and unlocks /admin).
 */
import { drizzle } from "drizzle-orm/postgres-js";
import postgres from "postgres";
import * as schema from "../src/db/schema";

const url = process.env.DATABASE_URL;
if (!url) {
  console.error("DATABASE_URL is not set. Copy .env.example to .env.local and fill it in.");
  process.exit(1);
}
if (process.env.NODE_ENV === "production" && !process.argv.includes("--force")) {
  console.error("Refusing to seed with NODE_ENV=production. Pass --force if you really mean it.");
  process.exit(1);
}

const sql = postgres(url, { max: 1, connection: { TimeZone: "UTC" } });
const db = drizzle(sql, { schema });

const technologies = [
  { key: "TYPESCRIPT", label: "TypeScript", color: "#3178c6" },
  { key: "REACT", label: "React", color: "#61dafb" },
  { key: "NEXTJS", label: "Next.js", color: "#e5e5e5" },
  { key: "RUST", label: "Rust", color: "#dea584" },
  { key: "POSTGRES", label: "Postgres", color: "#336791" },
  { key: "LUAU", label: "Luau", color: "#00a2ff" },
];

const roles = [
  {
    key: "FOUNDER",
    label: "Founder",
    description: "Started it, shipped it, still answering the support emails.",
    color: "#a855f7",
  },
  {
    key: "FULL_STACK",
    label: "Full stack",
    description: "Frontend, backend and the infrastructure in between.",
    color: "#22c55e",
  },
];

const projects = [
  {
    slug: "nev-so",
    name: "nev.so",
    shortDescription: "The home for all things Nevulo. You're looking at it.",
    background: "linear-gradient(135deg, #4c1d95 0%, #7c3aed 50%, #c084fc 100%)",
    timeline: { startYear: 2019 },
    links: { github: "https://github.com/Nevvulo/portfolio", website: "https://nev.so" },
    technologies: ["TYPESCRIPT", "REACT", "NEXTJS", "POSTGRES"],
    roles: ["FOUNDER", "FULL_STACK"],
    contentSections: [
      {
        id: "what",
        emoji: "🪐",
        header: "What it is",
        text: "A portfolio that grew a blog, a games hub, supporter perks and a live link into the Nevulo network.",
      },
    ],
    displayOrder: 0,
  },
  {
    slug: "netvulo",
    name: "Netvulo",
    shortDescription: "The realtime backbone behind nev.so, the bots and the games.",
    background: "linear-gradient(135deg, #0f172a 0%, #1e3a8a 60%, #38bdf8 100%)",
    timeline: { startYear: 2025 },
    links: {},
    technologies: ["RUST", "POSTGRES"],
    roles: ["FOUNDER"],
    contentSections: [],
    displayOrder: 1,
  },
];

const software = [
  {
    slug: "golfquest",
    name: "GolfQuest",
    shortDescription: "Mini golf, but it's a quest.",
    type: "game",
    category: "game",
    status: "active",
    background: "linear-gradient(135deg, #14532d 0%, #22c55e 100%)",
    technologies: ["LUAU"],
    platforms: ["roblox"],
    isFeatured: true,
    displayOrder: 0,
  },
];

const posts = [
  {
    slug: "hello-world",
    title: "Hello, world",
    description: "A seeded post so the blog isn't empty on a fresh clone.",
    body: [
      "Welcome to your local copy of **nev.so**.",
      "",
      "This post came from `scripts/seed.ts`. Edit it from `/admin` once you've signed in as the creator,",
      "or point nevadmin at the same database.",
      "",
      "```ts",
      'console.log("it works");',
      "```",
    ].join("\n"),
    contentType: "article",
    labels: ["meta"],
    readTimeMins: 1,
    bentoSize: "large",
  },
  {
    slug: "members-only-demo",
    title: "Members only demo",
    description: "Visible to signed-in members, to show off post visibility.",
    body: "If you can read this you're signed in.",
    contentType: "article",
    labels: ["meta"],
    readTimeMins: 1,
    visibility: "members",
  },
];

async function main() {
  console.log("Seeding…");

  const creatorEmail = process.env.CREATOR_EMAIL?.trim().toLowerCase() || null;
  let creator = await db.query.users.findFirst({
    where: (u, { eq }) => eq(u.isCreator, true),
    orderBy: (u, { asc }) => [asc(u.id)],
  });
  if (!creator) {
    [creator] = await db
      .insert(schema.users)
      .values({
        username: "creator",
        displayName: "Creator",
        isCreator: true,
        bio: "Seeded creator account. Sign in with CREATOR_EMAIL to claim it.",
      })
      .returning();
  }
  if (!creator) throw new Error("Could not create the creator user");
  console.log(
    `  creator: #${creator.id}${creatorEmail ? ` (claimed on first sign-in as ${creatorEmail})` : ""}`,
  );

  await db.insert(schema.technologies).values(technologies).onConflictDoNothing();
  await db.insert(schema.roles).values(roles).onConflictDoNothing();
  await db.insert(schema.projects).values(projects).onConflictDoNothing();
  await db.insert(schema.software).values(software).onConflictDoNothing();

  const now = new Date();
  await db
    .insert(schema.blogPosts)
    .values(
      posts.map((p, i) => ({
        ...p,
        authorId: creator.id,
        status: "published",
        bentoOrder: i,
        publishedAt: new Date(now.getTime() - i * 86_400_000),
      })),
    )
    .onConflictDoNothing();

  await db
    .insert(schema.inventoryItems)
    .values({
      slug: "founders-sticker",
      name: "Founder's sticker",
      description: "A collectible handed to early supporters.",
      rarity: "rare",
      type: "collectible",
    })
    .onConflictDoNothing();

  console.log(
    `  ${technologies.length} technologies, ${roles.length} roles, ${projects.length} projects, ` +
      `${software.length} software, ${posts.length} posts, 1 inventory item`,
  );
  console.log("Done. Run `bun dev` and open http://localhost:3000");
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => sql.end());
