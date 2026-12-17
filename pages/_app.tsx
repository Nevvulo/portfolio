import { config } from "@fortawesome/fontawesome-svg-core";
import { MotionGate } from "@/components/motion/MotionGate";
import "@fortawesome/fontawesome-svg-core/styles.css";
config.autoAddCss = false; // Prevent FA from adding CSS (we import it above)

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LazyMotion } from "framer-motion";
import type { AppProps } from "next/app";
import Head from "next/head";
import Router, { useRouter } from "next/router";
import NProgress from "nprogress";
import React, { useEffect, useState } from "react";
import { createGlobalStyle, ThemeProvider } from "styled-components";
import { AuthProvider } from "@/src/lib/auth";
import { SiteBackdrop } from "../components/backgrounds/SiteBackdrop";
import { ErrorBoundary } from "../components/ErrorBoundary";
import { AuthenticatedUserProvider } from "../components/providers/AuthenticatedUserProvider";
import { DarkTheme, LightTheme } from "../constants/theme";
import { useDocumentTheme } from "../hooks/useDocumentTheme";
import { useTheme } from "../hooks/useTheme";
import "../styles/globals.css"; // Tailwind CSS
import "./nprogress.css"; //styles for nprogress

export default function MyApp({ Component, pageProps }: AppProps) {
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
          <AuthProvider>
            <AuthenticatedUserProvider>
              <ThemeProvider theme={theme}>
                <LazyMotion key="app" strict features={loadMotionFeatures}>
                  <MotionGate>
                    <GlobalStyle />
                    <MainHead />
                    {/* fixed lava veil behind everything — outside #scroll-container */}
                    <SiteBackdrop />
                    {/* biome-ignore lint/correctness/useUniqueElementIds: fixed id looked up via getElementById by scroll code across the app */}
                    <div id="scroll-container">
                      <Component {...pageProps} />
                    </div>
                  </MotionGate>
                </LazyMotion>
              </ThemeProvider>
            </AuthenticatedUserProvider>
          </AuthProvider>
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

  /* the veil's average tone: it is also what shows in the scrollbar gutter
     (see styles/globals.css) */
  body {
    background: var(--veil-floor, var(--bg));
    color: var(--ink);
  }
`;

const loadMotionFeatures = () => import("../utils/animation").then((res) => res.animationFeatures);
