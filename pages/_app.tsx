import { MotionGate } from "@/components/motion/MotionGate";
import { config } from "@fortawesome/fontawesome-svg-core";
import "@fortawesome/fontawesome-svg-core/styles.css";
config.autoAddCss = false; // Prevent FA from adding CSS (we import it above)

import { ClerkProvider } from "@clerk/nextjs";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LazyMotion } from "framer-motion";
import type { AppProps } from "next/app";
import Head from "next/head";
import Router, { useRouter } from "next/router";
import NProgress from "nprogress";
import React, { useEffect, useState } from "react";
import { createGlobalStyle, ThemeProvider } from "styled-components";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { SiteBackdrop } from "../components/backgrounds/SiteBackdrop";
import { AuthenticatedUserProvider } from "../components/providers/AuthenticatedUserProvider";
import { DarkTheme, LightTheme } from "../constants/theme";
import { useDocumentTheme } from "../hooks/useDocumentTheme";
import { useTheme } from "../hooks/useTheme";
import "../styles/globals.css"; // Tailwind CSS
import "./nprogress.css"; //styles for nprogress

// Clerk appearance to match site theme
const clerkAppearance = {
  variables: {
    colorPrimary: "#f5a3c7",
    colorBackground: "#1d1121",
    colorText: "#fbf3f6",
    colorTextSecondary: "rgba(251, 243, 246, 0.76)",
    colorTextOnPrimaryBackground: "#2a0f24",
    colorInputBackground: "rgba(251, 243, 246, 0.06)",
    colorInputText: "#fbf3f6",
    colorNeutral: "#fbf3f6",
    borderRadius: "14px",
  },
  elements: {
    card: {
      backgroundColor: "rgba(29, 17, 33, 0.96)",
      border: "1px solid rgba(251, 243, 246, 0.10)",
    },
    formButtonPrimary: {
      background: "linear-gradient(135deg, #ffd9ea 0%, #fcc8e0 45%, #e2d3ff 100%)",
      color: "#2a0f24",
      "&:hover": {
        background: "linear-gradient(135deg, #ffd9ea 0%, #fcc8e0 45%, #e2d3ff 100%)",
        color: "#2a0f24",
      },
    },
    socialButtonsBlockButton: {
      border: "1px solid rgba(245, 163, 199, 0.18)",
      color: "#fbf3f6",
    },
    socialButtonsBlockButtonText: {
      color: "#fbf3f6",
    },
    userButtonPopoverActionButton: {
      color: "#fbf3f6",
      "&:hover": {
        color: "#fbf3f6",
        backgroundColor: "rgba(245, 163, 199, 0.18)",
      },
    },
    userButtonPopoverActionButtonText: {
      color: "#fbf3f6",
    },
    userButtonPopoverActionButtonIcon: {
      color: "#fbf3f6",
    },
    "userButtonPopoverActionButton:hover": {
      color: "#fbf3f6",
    },
    userButtonPopoverCustomItemButton: {
      color: "#fbf3f6",
      "&:hover": {
        color: "#fbf3f6",
        backgroundColor: "rgba(245, 163, 199, 0.18)",
      },
    },
    userButtonPopoverCustomItemButtonText: {
      color: "#fbf3f6",
    },
    userButtonPopoverCustomItemButtonIcon: {
      color: "#fbf3f6",
    },
    userButtonPopoverFooter: {
      color: "rgba(251, 243, 246, 0.76)",
    },
    navbarButton: {
      color: "#fbf3f6",
    },
    navbarButtonIcon: {
      color: "#fbf3f6",
    },
    tabsListTabButton: {
      color: "rgba(251, 243, 246, 0.76)",
      "&[data-active='true']": {
        color: "#fbf3f6",
      },
    },
    billingTabsListTab: {
      color: "rgba(251, 243, 246, 0.76)",
    },
    billingTabsListTabActive: {
      color: "#fbf3f6",
    },
    billingTabsListTab__selected: {
      color: "#fbf3f6",
    },
    profileSectionContent: {
      color: "#fbf3f6",
    },
  },
};

export default function MyApp({ Component, router, pageProps }: AppProps) {
  const [userTheme, , themeMounted] = useTheme();
  const theme = userTheme === "light" ? LightTheme : DarkTheme;
  useDocumentTheme(userTheme, themeMounted);
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000,
            refetchOnWindowFocus: false,
          },
        },
      }),
  );

  // FOUC prevention - mark fonts as loaded
  useEffect(() => {
    if (typeof document !== "undefined") {
      // Check if fonts are already loaded (cached)
      if (document.fonts.status === "loaded") {
        document.documentElement.classList.add("fonts-loaded");
      } else {
        document.fonts.ready.then(() => {
          document.documentElement.classList.add("fonts-loaded");
        });
      }
    }
  }, []);

  return (
    <React.StrictMode>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <ClerkProvider publishableKey={process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY!} appearance={clerkAppearance}>
              <AuthenticatedUserProvider>
                  <ThemeProvider theme={theme}>
                    <LazyMotion key="app" strict features={loadMotionFeatures}>
                      <MotionGate>
                      <GlobalStyle />
                      <MainHead />
                      {/* fixed lava veil behind everything — outside #scroll-container */}
                      <SiteBackdrop />
                      <div id="scroll-container">
                        <Component {...pageProps} />
                      </div>
                      </MotionGate>
                    </LazyMotion>
                  </ThemeProvider>
              </AuthenticatedUserProvider>
          </ClerkProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </React.StrictMode>
  );
}

function MainHead() {
  // Each route is its own canonical URL (no query string or hash). Keyed, so
  // a page that sets its own replaces this one instead of adding a second.
  const { asPath } = useRouter();
  const path = asPath.split(/[?#]/)[0]?.replace(/\/$/, "") ?? "";
  return (
    <Head key="main">
      <title>Nevulo</title>
      <meta name="viewport" content="width=device-width, initial-scale=1" />
      <meta name="author" content="Blake" />
      <meta name="robots" content="index, follow" key="robots" />
      <link rel="canonical" href={`https://nev.so${path}`} key="canonical" />
    </Head>
  );
}

// Progress bar binding events
Router.events.on("routeChangeStart", () => NProgress.start());
Router.events.on("routeChangeComplete", () => NProgress.done());
Router.events.on("routeChangeError", () => NProgress.done());

const GlobalStyle = createGlobalStyle`
  @property --bled {
    syntax: "<number>";
    initial-value: 0;
    inherits: false;
  }

  @property --scan {
    syntax: "<number>";
    initial-value: 0;
    inherits: false;
  }

  html,
  #__next,
  #root,
  body {
    margin: 0;
    padding: 0;
  }

  body {
    background: var(--bg);
    color: var(--ink);
  }
`;

const loadMotionFeatures = () => import("../utils/animation").then((res) => res.animationFeatures);
