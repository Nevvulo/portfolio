import { ImageResponse } from "next/og";
import type { NextRequest } from "next/server";
import { SKULL } from "@/components/brand/skull-data";

export const config = {
  runtime: "edge",
};

/**
 * Satori can't read woff2 (and pinned gstatic URLs rot), so resolve the
 * current TrueType file through the Google Fonts CSS API, which serves TTF to
 * non-browser user agents.
 */
async function loadGoogleFont(query: string): Promise<ArrayBuffer> {
  const css = await (await fetch(`https://fonts.googleapis.com/css2?${query}`)).text();
  const src = css.match(/src: url\((.+?)\) format\('(?:opentype|truetype)'\)/)?.[1];
  if (!src) throw new Error(`No TrueType source for font query "${query}"`);
  return (await fetch(src)).arrayBuffer();
}

// Sixtyfour for the wordmark, Inter for titles/subtitles
const sixtyfourFontPromise = loadGoogleFont("family=Sixtyfour");
const interFontPromise = loadGoogleFont("family=Inter:wght@700");

// Rosewater Folio base: the dark --bg plum with a soft wax glow
const OG_BACKGROUND = "#140b17";
const ROSEWATER_GLOW = "radial-gradient(60% 60% at 30% 40%, #3a1446 0%, transparent 70%)";

// The soft skull in the wordmark's pearl gradient, reused across templates
function SkullSvg({ size }: { size: number }) {
  return (
    // biome-ignore lint/a11y/noSvgWithoutTitle: next/og rasterises this into the PNG; it never reaches the DOM or a screen reader
    <svg
      width={size}
      height={(size * SKULL.height) / SKULL.width}
      viewBox={`0 0 ${SKULL.width} ${SKULL.height}`}
    >
      <defs>
        {/* biome-ignore lint/correctness/useUniqueElementIds: satori resolves url(#skull) within this one rendered image, so a static id is what it needs */}
        <linearGradient id="skull" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0.34" stopColor="#fff8fb" />
          <stop offset="0.72" stopColor="#f6cfe1" />
          <stop offset="1" stopColor="#d6c2ff" />
        </linearGradient>
      </defs>
      <path
        fill="url(#skull)"
        fillRule="evenodd"
        transform={`translate(${SKULL.shift[0]} ${SKULL.shift[1]})`}
        d={SKULL.path}
      />
    </svg>
  );
}

// Branding row (skull + "nevulo" text)
function Branding({ skullSize, fontSize }: { skullSize: number; fontSize: number }) {
  return (
    <div style={{ display: "flex", alignItems: "center", gap: "16px" }}>
      <SkullSvg size={skullSize} />
      <span
        style={{
          fontFamily: "Sixtyfour",
          fontSize: `${fontSize}px`,
          color: "white",
          letterSpacing: "-1px",
        }}
      >
        nevulo
      </span>
    </div>
  );
}

export default async function handler(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);

    const title = searchParams.get("title");
    const subtitle = searchParams.get("subtitle");
    const image = searchParams.get("image");
    const type = searchParams.get("type") || "default";

    const [sixtyfourFont, interFont] = await Promise.all([sixtyfourFontPromise, interFontPromise]);

    const fonts = [
      { name: "Sixtyfour", data: sixtyfourFont, style: "normal" as const, weight: 400 as const },
      { name: "Inter", data: interFont, style: "normal" as const, weight: 700 as const },
    ];

    // Article template: faded background image with branded overlay
    if (type === "article" && image) {
      return new ImageResponse(
        <div
          style={{
            height: "100%",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            background: OG_BACKGROUND,
            position: "relative",
          }}
        >
          {/* Background image */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              display: "flex",
            }}
          >
            {/* biome-ignore lint/performance/noImgElement: next/og (satori) only renders plain <img>; next/image does not exist there */}
            <img
              src={image}
              alt=""
              style={{
                width: "100%",
                height: "100%",
                objectFit: "cover",
                opacity: 0.35,
              }}
            />
          </div>

          {/* Gradient overlay */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background:
                "linear-gradient(180deg, rgba(20,11,23,0.1) 0%, rgba(20,11,23,0.45) 50%, rgba(20,11,23,0.9) 100%)",
            }}
          />

          {/* Content */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "60px",
              position: "relative",
              zIndex: 1,
            }}
          >
            <Branding skullSize={64} fontSize={32} />

            {title && (
              <h1
                style={{
                  fontFamily: "Inter",
                  fontSize: title.length > 40 ? "48px" : "56px",
                  fontWeight: "700",
                  color: "white",
                  margin: 0,
                  marginTop: "24px",
                  marginBottom: subtitle ? "16px" : "0",
                  textShadow: "0 4px 20px rgba(0, 0, 0, 0.5)",
                  lineHeight: 1.2,
                  maxWidth: "1080px",
                }}
              >
                {title}
              </h1>
            )}

            {subtitle && (
              <p
                style={{
                  fontFamily: "Inter",
                  fontSize: "24px",
                  color: "rgba(255, 255, 255, 0.7)",
                  margin: 0,
                  maxWidth: "900px",
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
        </div>,
        { width: 1200, height: 630, fonts },
      );
    }

    // Default template with title/subtitle: branding top-left, text below
    if (title) {
      return new ImageResponse(
        <div
          style={{
            height: "100%",
            width: "100%",
            display: "flex",
            flexDirection: "column",
            background: OG_BACKGROUND,
            position: "relative",
          }}
        >
          {/* Rosewater glow */}
          <div
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              background: ROSEWATER_GLOW,
            }}
          />

          {/* Content */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              padding: "60px",
              position: "relative",
              zIndex: 1,
            }}
          >
            <Branding skullSize={64} fontSize={32} />

            <h1
              style={{
                fontFamily: "Inter",
                fontSize: title.length > 40 ? "48px" : "56px",
                fontWeight: "700",
                color: "white",
                margin: 0,
                marginTop: "24px",
                marginBottom: subtitle ? "16px" : "0",
                lineHeight: 1.2,
                maxWidth: "1080px",
              }}
            >
              {title}
            </h1>

            {subtitle && (
              <p
                style={{
                  fontFamily: "Inter",
                  fontSize: "24px",
                  color: "rgba(255, 255, 255, 0.7)",
                  margin: 0,
                  maxWidth: "900px",
                }}
              >
                {subtitle}
              </p>
            )}
          </div>
        </div>,
        { width: 1200, height: 630, fonts },
      );
    }

    // No params: centered branding
    return new ImageResponse(
      <div
        style={{
          height: "100%",
          width: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: OG_BACKGROUND,
          position: "relative",
        }}
      >
        {/* Rosewater glow */}
        <div
          style={{
            position: "absolute",
            top: 0,
            left: 0,
            right: 0,
            bottom: 0,
            background: ROSEWATER_GLOW,
          }}
        />

        <div
          style={{
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            position: "relative",
            zIndex: 1,
          }}
        >
          <SkullSvg size={160} />
          <span
            style={{
              fontFamily: "Sixtyfour",
              fontSize: "80px",
              fontWeight: "400",
              color: "white",
              marginTop: "40px",
              letterSpacing: "-2px",
              textShadow: "0 4px 24px rgba(245, 163, 199, 0.35)",
            }}
          >
            nevulo
          </span>
        </div>
      </div>,
      { width: 1200, height: 630, fonts },
    );
  } catch (e) {
    console.log(`${e instanceof Error ? e.message : "Unknown error"}`);
    return new Response("Failed to generate the image", {
      status: 500,
    });
  }
}
