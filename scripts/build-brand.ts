/**
 * Builds the brand kit in public/brand/ (and the favicon set in public/) from
 * two sources of truth:
 *
 *  - the soft skull silhouette, public/mask.svg (what <SkullMark> masks with)
 *  - the wordmark geometry, components/brand/wordmark-data.ts
 *
 * Everything is plain SVG with no fonts, scripts or external requests, so the
 * files work as <img>, CSS backgrounds, in design tools and in video renders.
 * The intro files animate with SMIL only (no CSS), which every browser plays
 * inside <img> and which headless renderers can step frame by frame.
 *
 *   bun scripts/build-brand.ts
 */
import { mkdir } from "node:fs/promises";
import sharp from "sharp";
import { WORDMARK } from "../components/brand/wordmark-data";

const OUT = "public/brand";

// ---- Palette (mirrors styles/tokens.css) ----------------------------------

/** pearl: for dark surfaces. ink: for light surfaces (a light pink, not a dark ink). */
type Tone = "pearl" | "ink";

const BG = "#140b17";

/** --grad-wordmark, dark and light themes: [offset, colour] top to bottom */
const WORDMARK_GRADIENT: Record<Tone, Array<[number, string]>> = {
  pearl: [
    [0.34, "#fff8fb"],
    [0.72, "#f6cfe1"],
    [1, "#d6c2ff"],
  ],
  ink: [
    [0.3, "#f2689f"],
    [0.68, "#e67fbe"],
    [1, "#b388f0"],
  ],
};

const SPARKLE_FILL: Record<Tone, string> = { pearl: "#f5a3c7", ink: "#a82a62" };
const GLINT: Record<Tone, string> = { pearl: "#ffffff", ink: "#ffffff" };

// ---- Geometry -------------------------------------------------------------

const { pills, pillHeight: PH } = WORDMARK;
const INK = {
  left: Math.min(...pills.map((p) => p[0])),
  right: Math.max(...pills.map((p) => p[0] + p[2])),
  top: Math.min(...pills.map((p) => p[1])),
  bottom: Math.max(...pills.map((p) => p[1])) + PH,
};
/** Optical middle of the word: the x-height rows, nudged up for the "l" */
const INK_MID = (INK.top + INK.bottom) / 2 + 36;

/** The skull: its silhouette path and the box Affinity exported it in */
const maskSource = await Bun.file("public/mask.svg").text();
const SKULL_PATH = maskSource.match(/<path d="([^"]+)"/)?.[1];
const skullShift = maskSource.match(/matrix\(1,0,0,1,(-?[\d.]+),(-?[\d.]+)\)/);
if (!SKULL_PATH || !skullShift) throw new Error("public/mask.svg: silhouette path not found");
const SKULL = { w: 898, h: 828, dx: Number(skullShift[1]), dy: Number(skullShift[2]) };

/** Lockup proportions, as the homepage hero sets them (in 1/1000 em) */
const SKULL_W = 840;
const SKULL_H = (SKULL_W * SKULL.h) / SKULL.w;
const LOCKUP_GAP = 323;
const PAD = 120;

const SPARKLE_PATH =
  "M12 0C12.9 6.6 17.4 11.1 24 12C17.4 12.9 12.9 17.4 12 24C11.1 17.4 6.6 12.9 0 12C6.6 11.1 11.1 6.6 12 0Z";

const n = (v: number) => String(Math.round(v * 100) / 100);

// ---- Intro timeline (ms), mirroring app/HomePage.tsx ----------------------

const T = {
  /** the dot breathes in, then becomes the first pill */
  dotMs: 350,
  firstAt: 350 + 200,
  firstMs: 460,
  dominoAt: 350 + 420,
  dominoDoneAt: 350 + 1500,
  popMs: 140,
  stretchMs: 360,
  skullAt: 350 + 1320,
  skullMs: 560,
  glintAt: 350 + 1560,
  glintMs: 600,
  sparkleAt: 350 + 1650,
  sparkleMs: 520,
};
const ROW_WEIGHT = 2;
const CADENCE = 0.8;
/** EASE.silk / EASE.glide / EASE.petal as SMIL keySplines */
const SILK = "0.16 1 0.3 1";
const GLIDE = "0.32 0.72 0 1";

const s = (ms: number) => `${n(ms / 1000)}s`;

// ---- Pieces ---------------------------------------------------------------

function gradientDef(id: string, tone: Tone, y0: number, y1: number): string {
  const stops = WORDMARK_GRADIENT[tone]
    .map(([offset, colour]) => `<stop offset="${offset}" stop-color="${colour}"/>`)
    .join("");
  return `<linearGradient id="${id}" gradientUnits="userSpaceOnUse" x1="0" y1="${n(y0)}" x2="0" y2="${n(y1)}">${stops}</linearGradient>`;
}

/** The wordmark gradient over an element's own bounding box (for the skull,
 *  whose path lives in Affinity's coordinates) */
function boxGradientDef(id: string, tone: Tone): string {
  const stops = WORDMARK_GRADIENT[tone]
    .map(([offset, colour]) => `<stop offset="${offset}" stop-color="${colour}"/>`)
    .join("");
  return `<linearGradient id="${id}" x1="0" y1="0" x2="0" y2="1">${stops}</linearGradient>`;
}

/** The skull, scaled to `width` with its top-left at (x, y) */
function skull(x: number, y: number, width: number, fill: string, inner = ""): string {
  const k = width / SKULL.w;
  return `<g transform="translate(${n(x)} ${n(y)}) scale(${n(k * 1000) === "0" ? k : k.toFixed(5)})"><path fill="${fill}" fill-rule="evenodd" transform="translate(${SKULL.dx} ${SKULL.dy})" d="${SKULL_PATH}"/>${inner}</g>`;
}

function pillRect(p: readonly [number, number, number], inner = ""): string {
  const [x, y, w] = p;
  const attrs = `x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(PH)}" rx="${n(PH / 2)}"`;
  return inner ? `<rect ${attrs}>${inner}</rect>` : `<rect ${attrs}/>`;
}

/** The first pill: top of the leftmost column */
const FIRST = pills.reduce(
  (best, p) => {
    if (p[0] - INK.left > PH / 2) return best;
    return p[1] < best[1] ? p : best;
  },
  pills.find((p) => p[0] - INK.left <= PH / 2) ?? pills[0],
);

/**
 * A pill that pops as a dot at its left cap and stretches rightward: x, y,
 * width and height animate together so the capsule keeps its round caps.
 */
function animatedPill(p: readonly [number, number, number], delay: number, first: boolean): string {
  const [x, y, w] = p;
  const cap = Math.min(w, PH);
  const pop = first ? 0 : T.popMs;
  const stretch = first ? T.firstMs : T.stretchMs;
  const total = pop + stretch;
  const k = n(pop / total);
  const common = `begin="${s(delay)}" dur="${s(total)}" fill="freeze" calcMode="spline"`;
  const anim = first
    ? // already the dot: only the stretch
      `<animate attributeName="width" values="${n(cap)};${n(w)}" keyTimes="0;1" keySplines="${GLIDE}" ${common}/>`
    : `<animate attributeName="width" values="0;${n(cap)};${n(w)}" keyTimes="0;${k};1" keySplines="${SILK};${GLIDE}" ${common}/>` +
      `<animate attributeName="height" values="0;${n(PH)};${n(PH)}" keyTimes="0;${k};1" keySplines="${SILK};0 0 1 1" ${common}/>` +
      `<animate attributeName="x" values="${n(x + cap / 2)};${n(x)};${n(x)}" keyTimes="0;${k};1" keySplines="${SILK};0 0 1 1" ${common}/>` +
      `<animate attributeName="y" values="${n(y + PH / 2)};${n(y)};${n(y)}" keyTimes="0;${k};1" keySplines="${SILK};0 0 1 1" ${common}/>`;
  // resting state before `begin`: nothing (the first pill is the dot's size)
  const rest = first
    ? `x="${n(x)}" y="${n(y)}" width="${n(cap)}" height="${n(PH)}"`
    : `x="${n(x + cap / 2)}" y="${n(y + PH / 2)}" width="0" height="0"`;
  return `<rect ${rest} rx="${n(PH / 2)}">${anim}</rect>`;
}

function dominoDelays(): number[] {
  const anchor = (p: readonly [number, number, number]) => ({
    x: p[0] + Math.min(p[2], PH) / 2,
    y: p[1] + PH / 2,
  });
  const origin = anchor(FIRST);
  const keys = pills.map((p) => {
    const c = anchor(p);
    return Math.max(0, c.x - origin.x + ROW_WEIGHT * (c.y - origin.y));
  });
  const maxKey = Math.max(...keys) || 1;
  const span = T.dominoDoneAt - T.popMs - T.stretchMs - T.dominoAt;
  return keys.map((key) => T.dominoAt + span * (key / maxKey) ** CADENCE);
}

// ---- Documents ------------------------------------------------------------

function svg(viewBox: [number, number, number, number], body: string, title: string): string {
  const [x, y, w, h] = viewBox.map(n);
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${x} ${y} ${w} ${h}" role="img" aria-label="${title}"><title>${title}</title>${body}</svg>\n`;
}

function skullMark(tone: Tone): string {
  const body = `<defs>${boxGradientDef("s", tone)}</defs>${skull(0, 0, SKULL.w, "url(#s)")}`;
  return svg([0, 0, SKULL.w, SKULL.h], body, "nevulo skull");
}

function wordmark(tone: Tone): string {
  const body = `<defs>${gradientDef("g", tone, 0, 1000)}</defs><g fill="url(#g)">${pills.map((p) => pillRect(p)).join("")}</g>`;
  return svg(
    [INK.left - 40, INK.top - 40, INK.right - INK.left + 80, INK.bottom - INK.top + 80],
    body,
    "nevulo",
  );
}

/** The wordmark as a tight, solid silhouette: the CSS mask <NevuloWordmark> paints through */
function wordmarkMask(): string {
  const body = `<g fill="#fff" transform="translate(${n(-INK.left)} ${n(-INK.top)})">${pills.map((p) => pillRect(p)).join("")}</g>`;
  return svg([0, 0, INK.right - INK.left, INK.bottom - INK.top], body, "nevulo");
}

/** Where the lockup puts things: the wordmark's text box starts at `wordX` */
const LOCKUP = {
  skullX: 0,
  skullY: INK_MID - SKULL_H / 2,
  wordX: SKULL_W + LOCKUP_GAP - INK.left,
};
const LOCKUP_BOX: [number, number, number, number] = [
  -PAD,
  Math.min(LOCKUP.skullY, INK.top) - PAD,
  LOCKUP.wordX + INK.right + PAD * 2,
  Math.max(SKULL_H, INK.bottom - INK.top) + PAD * 2,
];

function lockup(tone: Tone): string {
  const body =
    `<defs>${gradientDef("g", tone, 0, 1000)}${boxGradientDef("s", tone)}</defs>` +
    skull(LOCKUP.skullX, LOCKUP.skullY, SKULL_W, "url(#s)") +
    `<g fill="url(#g)" transform="translate(${n(LOCKUP.wordX)} 0)">${pills.map((p) => pillRect(p)).join("")}</g>`;
  return svg(LOCKUP_BOX, body, "nevulo");
}

/**
 * The intro: a dot breathes in, stretches into the first pill, the rest of the
 * wordmark dominoes in left to right, the skull pops up beside it, a glint
 * sweeps the letters and a sparkle lands on the "o". Plays once and holds.
 */
function intro(tone: Tone, plate: boolean): string {
  const delays = dominoDelays();
  const firstCap = Math.min(FIRST[2], PH);
  const dot = { x: FIRST[0] + firstCap / 2, y: FIRST[1] + PH / 2 };

  const pillEls = pills
    .map((p, i) =>
      p === FIRST ? animatedPill(p, T.firstAt, true) : animatedPill(p, delays[i] ?? 0, false),
    )
    .join("");

  // The dot's breath: the first pill's group scales up around the dot
  const breath =
    `<animateTransform attributeName="transform" type="scale" values="0.35;1" keyTimes="0;1" calcMode="spline" keySplines="${SILK}" begin="0s" dur="${s(T.dotMs)}" fill="freeze"/>` +
    `<animate attributeName="opacity" values="0;1" begin="0s" dur="${s(T.dotMs)}" fill="freeze"/>`;

  // The skull's pop: rises out of its jaw with a tilt and one soft overshoot
  const k = SKULL_W / SKULL.w;
  const jaw = { x: SKULL_W / 2, y: SKULL_H * 0.9 };
  const pop = `begin="${s(T.skullAt)}" dur="${s(T.skullMs)}" fill="freeze"`;
  const skullEl =
    `<g transform="translate(${n(LOCKUP.skullX + jaw.x)} ${n(LOCKUP.skullY + jaw.y)})">` +
    `<g opacity="0">` +
    `<animate attributeName="opacity" values="0;1" begin="${s(T.skullAt)}" dur="0.14s" fill="freeze"/>` +
    `<animateTransform attributeName="transform" type="translate" values="0 ${n(SKULL_H * 0.18)};0 0" keyTimes="0;1" calcMode="spline" keySplines="${SILK}" ${pop}/>` +
    `<animateTransform attributeName="transform" type="rotate" additive="sum" values="-9;1.2;0" keyTimes="0;0.55;1" calcMode="spline" keySplines="${GLIDE};0.4 0 0.6 1" ${pop}/>` +
    `<animateTransform attributeName="transform" type="scale" additive="sum" values="0.62;1.038;1" keyTimes="0;0.5;1" calcMode="spline" keySplines="${GLIDE};0.4 0 0.6 1" ${pop}/>` +
    `<g transform="translate(${n(-jaw.x)} ${n(-jaw.y)}) scale(${k.toFixed(5)})"><path fill="url(#s)" fill-rule="evenodd" transform="translate(${SKULL.dx} ${SKULL.dy})" d="${SKULL_PATH}"/></g>` +
    `</g></g>`;

  // The glint: a soft white band sweeps the finished letters, clipped to them
  const inkW = INK.right - INK.left;
  const bandW = inkW * 0.5;
  const glint =
    `<g clip-path="url(#letters)" opacity="0">` +
    `<animate attributeName="opacity" values="0;1;1;0" keyTimes="0;0.3;0.7;1" begin="${s(T.glintAt)}" dur="${s(T.glintMs)}" fill="freeze"/>` +
    `<rect y="${n(INK.top - 20)}" width="${n(bandW)}" height="${n(INK.bottom - INK.top + 40)}" fill="url(#band)" x="${n(INK.left - bandW)}" transform="skewX(-15)">` +
    `<animate attributeName="x" values="${n(INK.left - bandW)};${n(INK.right + bandW * 0.4)}" keyTimes="0;1" calcMode="spline" keySplines="0.37 0 0.63 1" begin="${s(T.glintAt)}" dur="${s(T.glintMs)}" fill="freeze"/>` +
    `</rect></g>`;

  // The sparkle on the "o"'s shoulder
  const sparkleSize = 120;
  const sparkleAt = { x: INK.right + 40, y: INK.top - 110 };
  const sparkle =
    `<g transform="translate(${n(sparkleAt.x)} ${n(sparkleAt.y)})"><g transform="scale(0)">` +
    `<animateTransform attributeName="transform" type="scale" values="0;1.12;1" keyTimes="0;0.6;1" calcMode="spline" keySplines="${GLIDE};0.4 0 0.6 1" begin="${s(T.sparkleAt)}" dur="${s(T.sparkleMs)}" fill="freeze"/>` +
    `<animateTransform attributeName="transform" type="rotate" additive="sum" values="-30;0" keyTimes="0;1" calcMode="spline" keySplines="${SILK}" begin="${s(T.sparkleAt)}" dur="${s(T.sparkleMs)}" fill="freeze"/>` +
    `<path fill="${SPARKLE_FILL[tone]}" transform="translate(${-sparkleSize / 2} ${-sparkleSize / 2}) scale(${sparkleSize / 24})" d="${SPARKLE_PATH}"/>` +
    `</g></g>`;

  const defs =
    `<defs>${gradientDef("g", tone, 0, 1000)}${boxGradientDef("s", tone)}` +
    `<linearGradient id="band" x1="0" x2="1" y1="0" y2="0"><stop offset="0" stop-color="${GLINT[tone]}" stop-opacity="0"/><stop offset="0.5" stop-color="${GLINT[tone]}" stop-opacity="0.85"/><stop offset="1" stop-color="${GLINT[tone]}" stop-opacity="0"/></linearGradient>` +
    `<clipPath id="letters">${pills.map((p) => pillRect(p)).join("")}</clipPath></defs>`;

  const box: [number, number, number, number] = plate
    ? [LOCKUP_BOX[0] - 480, LOCKUP_BOX[1] - 620, LOCKUP_BOX[2] + 960, LOCKUP_BOX[3] + 1240]
    : [LOCKUP_BOX[0], LOCKUP_BOX[1] - 140, LOCKUP_BOX[2] + 80, LOCKUP_BOX[3] + 140];
  const plateEl = plate
    ? `<rect x="${n(box[0])}" y="${n(box[1])}" width="${n(box[2])}" height="${n(box[3])}" fill="${BG}"/>`
    : "";

  const body =
    defs +
    plateEl +
    skullEl +
    `<g transform="translate(${n(LOCKUP.wordX)} 0)">` +
    // the dot breathes in around its own centre, then the pills take over
    `<g fill="url(#g)"><g transform="translate(${n(dot.x)} ${n(dot.y)})"><g>${breath}<g transform="translate(${n(-dot.x)} ${n(-dot.y)})">${pillEls}</g></g></g></g>` +
    glint +
    sparkle +
    `</g>`;
  return svg(box, body, "nevulo");
}

/** App icon: the skull in the wordmark's pearl on the site's plum plate */
function icon(): string {
  const size = 1024;
  const w = 640;
  const h = (w * SKULL.h) / SKULL.w;
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><defs>${boxGradientDef("g", "pearl")}<radialGradient id="p" cx="0.3" cy="0.2" r="1"><stop offset="0" stop-color="#33183a"/><stop offset="1" stop-color="${BG}"/></radialGradient></defs><rect width="${size}" height="${size}" rx="225" fill="url(#p)"/>${skull((size - w) / 2, (size - h) / 2 + 8, w, "url(#g)")}</svg>\n`;
}

// ---- Write ----------------------------------------------------------------

// The silhouette as data, for places that need the path itself (the OG image)
await Bun.write(
  "components/brand/skull-data.ts",
  `/**
 * The soft skull silhouette as geometry (from public/mask.svg): draw \`path\`
 * with fill-rule evenodd, translated by \`shift\`, in a \`width\` x \`height\`
 * viewBox. Generated: edit scripts/build-brand.ts, not this.
 */
export const SKULL = {
  width: ${SKULL.w},
  height: ${SKULL.h},
  shift: [${SKULL.dx}, ${SKULL.dy}],
  path: "${SKULL_PATH}",
} as const;
`,
);

await mkdir(OUT, { recursive: true });

const files: Record<string, string> = {
  "skull-mark.svg": skullMark("pearl"),
  "skull-mark-ink.svg": skullMark("ink"),
  "nevulo-wordmark.svg": wordmark("pearl"),
  "nevulo-wordmark-ink.svg": wordmark("ink"),
  "nevulo-wordmark-mask.svg": wordmarkMask(),
  "nevulo-lockup.svg": lockup("pearl"),
  "nevulo-lockup-ink.svg": lockup("ink"),
  "nevulo-intro.svg": intro("pearl", false),
  "nevulo-intro-ink.svg": intro("ink", false),
  "nevulo-intro-plate.svg": intro("pearl", true),
};
for (const [name, content] of Object.entries(files)) {
  await Bun.write(`${OUT}/${name}`, content);
}
// The full-colour illustrated skull ships as drawn, plus the supporter tier
// skulls: the same drawing with its bone, shading and outline recoloured
const illustrated = await Bun.file("public/skull.svg").text();
await Bun.write(`${OUT}/skull.svg`, illustrated);
const recolour = (bone: string, shade: string, outline: string) =>
  illustrated
    .replaceAll("rgb(249,245,237)", bone)
    .replaceAll("rgb(220,211,202)", shade)
    .replace(/rgb\(7[4-7],3[56],(?:19|20|21)\)/g, outline);
await Bun.write(`${OUT}/skull-legend.svg`, recolour("#ffdf80", "#f3ad38", "#5e3306"));
await Bun.write(`${OUT}/skull-legend-2.svg`, recolour("#ff9be0", "#d765ff", "#531058"));

// Favicon set, all from the one icon
const iconSvg = icon();
await Bun.write("public/icon.svg", iconSvg);
const png = (size: number) => sharp(Buffer.from(iconSvg)).resize(size, size).png().toBuffer();
await Bun.write("public/icon-192.png", await png(192));
await Bun.write("public/icon-512.png", await png(512));
await Bun.write("public/apple-touch-icon.png", await png(180));
// The avatar: the icon full-bleed (no rounded corners), since avatars are
// cropped to a circle wherever they are shown
const avatarSvg = iconSvg.replace(' rx="225"', "");
await Bun.write(
  `${OUT}/avatar.png`,
  await sharp(Buffer.from(avatarSvg)).resize(512, 512).png().toBuffer(),
);
// Fallback for members with no picture of their own
await Bun.write("public/default-avatar.png", Bun.file(`${OUT}/avatar.png`));
// favicon.ico: a single 48px PNG in an ICO container
const ico = await png(48);
const header = Buffer.alloc(22);
header.writeUInt16LE(1, 2); // type: icon
header.writeUInt16LE(1, 4); // one image
header.writeUInt8(48, 6);
header.writeUInt8(48, 7);
header.writeUInt16LE(1, 10); // planes
header.writeUInt16LE(32, 12); // bpp
header.writeUInt32LE(ico.length, 14);
header.writeUInt32LE(22, 18);
await Bun.write("public/favicon.ico", Buffer.concat([header, ico]));

console.log(`brand kit: ${Object.keys(files).length + 3} files in ${OUT}/, favicons refreshed`);
