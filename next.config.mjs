import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

// Clerk is temporarily disabled — alias every @clerk/nextjs entry point to a
// local no-op stub so no clerk-js is loaded and nothing depends on the (removed)
// hosted instance. Delete this block + the alias usages below to re-enable.
const clerkStubAliases = {
  "@clerk/nextjs": "./src/lib/clerk-stub/client.tsx",
  "@clerk/nextjs/server": "./src/lib/clerk-stub/server.ts",
  "@clerk/nextjs/experimental": "./src/lib/clerk-stub/experimental.ts",
};

/** @type {import('next').NextConfig} */
const nextConfig = {
  output: "standalone",
  // Skip TypeScript errors during build (temporary for deployment)
  typescript: {
    ignoreBuildErrors: true,
  },
  // Turbopack configuration
  turbopack: {
    root: __dirname,
    resolveAlias: {
      // Clerk disabled — see clerkStubAliases above.
      ...clerkStubAliases,
    },
  },

  // Same alias for the Webpack fallback (used when not running Turbopack).
  webpack: (config) => {
    for (const [pkg, stub] of Object.entries(clerkStubAliases)) {
      // `$` = exact match so subpaths resolve to their own stub entry.
      config.resolve.alias[`${pkg}$`] = resolve(__dirname, stub);
    }
    return config;
  },

  // Experimental features for maximum performance
  experimental: {
    swcTraceProfiling: false,
    scrollRestoration: true,
    // Tree-shake icon packages to per-icon imports so they aren't duplicated
    // across chunks (FontAwesome showed 208 kB duplicated in DevTools)
    optimizePackageImports: [
      "@fortawesome/free-brands-svg-icons",
      "@fortawesome/free-solid-svg-icons",
      "@fortawesome/react-fontawesome",
    ],
  },

  // Strict mode for better React 19 compatibility
  reactStrictMode: true,

  // Optimize images - use modern formats
  images: {
    formats: ["image/avif", "image/webp"],
    remotePatterns: [
      {
        protocol: "https",
        hostname: "raw.githubusercontent.com",
      },
      {
        // GitHub user avatars
        protocol: "https",
        hostname: "avatars.githubusercontent.com",
      },
      {
        protocol: "https",
        hostname: "images.unsplash.com",
      },
      {
        // S3/MinIO storage for user uploads
        protocol: "https",
        hostname: "s3.nev.so",
      },
      {
        // Legacy Vercel Blob URLs (existing data)
        protocol: "https",
        hostname: "*.public.blob.vercel-storage.com",
      },
      {
        // YouTube thumbnails for embeds
        protocol: "https",
        hostname: "i.ytimg.com",
      },
      {
        // YouTube thumbnails for embeds (alternate domain)
        protocol: "https",
        hostname: "img.youtube.com",
      },
      {
        // Discord CDN for emojis and attachments
        protocol: "https",
        hostname: "cdn.discordapp.com",
      },
      {
        // Discord media proxy for attachments
        protocol: "https",
        hostname: "media.discordapp.net",
      },
      {
        // Clerk user avatars
        protocol: "https",
        hostname: "img.clerk.com",
      },
    ],
    // Configure valid quality values to prevent warnings
    qualities: [25, 50, 75, 100],
    // Minimize image sizes
    minimumCacheTTL: 31536000, // 1 year cache
  },

  // Rewrites
  async rewrites() {
    return {
      // beforeFiles: proxy ActivityPub/federation requests to Fly.io backend
      beforeFiles: [
        // Well-known endpoints for federation discovery
        {
          source: "/.well-known/webfinger",
          destination: "https://api.nev.so/.well-known/webfinger",
        },
        {
          source: "/.well-known/nodeinfo",
          destination: "https://api.nev.so/.well-known/nodeinfo",
        },
        {
          source: "/.well-known/host-meta",
          destination: "https://api.nev.so/.well-known/host-meta",
        },
        {
          source: "/.well-known/oauth-authorization-server",
          destination: "https://api.nev.so/.well-known/oauth-authorization-server",
        },
        // Matrix delegation
        {
          source: "/.well-known/matrix/:path*",
          destination: "https://api.nev.so/.well-known/matrix/:path*",
        },
        // NodeInfo
        {
          source: "/nodeinfo/:path*",
          destination: "https://api.nev.so/nodeinfo/:path*",
        },
        // ActivityPub actor profiles & inbox
        {
          source: "/users/:username",
          destination: "https://api.nev.so/users/:username",
        },
        {
          source: "/users/:username/:path*",
          destination: "https://api.nev.so/users/:username/:path*",
        },
        {
          source: "/inbox",
          destination: "https://api.nev.so/inbox",
        },
        // Mastodon API (for apps that use nev.so as instance domain)
        {
          source: "/api/v1/:path*",
          destination: "https://api.nev.so/api/v1/:path*",
        },
        {
          source: "/api/v2/:path*",
          destination: "https://api.nev.so/api/v2/:path*",
        },
        // Internal API (connected accounts, Matrix, etc.)
        {
          source: "/api/internal/:path*",
          destination: "https://api.nev.so/api/internal/:path*",
        },
        // OAuth (for Mastodon app login flow)
        {
          source: "/oauth/:path*",
          destination: "https://api.nev.so/oauth/:path*",
        },
      ],
      // afterFiles: regular rewrites
      afterFiles: [
        {
          source: "/@:username",
          destination: "/u/:username",
        },
      ],
      fallback: [],
    };
  },

  // Redirects
  async redirects() {
    return [
      {
        source: "/blog/:slug/images/:image",
        destination:
          "https://raw.githubusercontent.com/Nevvulo/blog/main/posts/assets/:slug/:image",
        permanent: true,
        basePath: false,
      },
      // Blog -> Learn redirects (articles moved from /blog to /learn)
      {
        source: "/blog",
        destination: "/learn",
        permanent: true,
      },
      {
        source: "/blog/:slug",
        destination: "/learn/:slug",
        permanent: true,
      },
      // Legacy /explore redirects (briefly used, now /learn)
      {
        source: "/explore",
        destination: "/learn",
        permanent: true,
      },
      {
        source: "/explore/:slug",
        destination: "/learn/:slug",
        permanent: true,
      },
      // About + Contact merged into /info
      {
        source: "/about",
        destination: "/info",
        permanent: true,
      },
      {
        source: "/contact",
        destination: "/info",
        permanent: true,
      },
      // /software renamed to /projects; old /projects (work timeline) now /work
      {
        source: "/software",
        destination: "/projects",
        permanent: true,
      },
      {
        source: "/software/:slug",
        destination: "/projects",
        permanent: true,
      },
      // there are no project detail pages: old deep links land on the gallery
      {
        source: "/projects/:slug",
        destination: "/projects",
        permanent: false,
      },
      // Old timeline deep-links used /projects?expand=<slug> — send those to /work
      {
        source: "/projects",
        has: [{ type: "query", key: "expand" }],
        destination: "/work",
        permanent: false,
      },
    ];
  },

  // Styled components compiler with modern JS targeting
  compiler: {
    styledComponents: true,
  },

  // Disable x-powered-by header
  poweredByHeader: false,

  // Baseline security headers on every response. There is deliberately no
  // Content-Security-Policy yet: the site runs inline boot scripts and embeds
  // Twitch, Discord, YouTube and Calendly, so a policy needs its own pass.
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "SAMEORIGIN" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          {
            key: "Permissions-Policy",
            value: "camera=(), microphone=(), geolocation=(), browsing-topics=()",
          },
          {
            key: "Strict-Transport-Security",
            // this host only: subdomains and preload are a separate decision
            value: "max-age=31536000",
          },
        ],
      },
    ];
  },
};

export default nextConfig;
