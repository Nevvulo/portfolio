"use client";

import { MotionGate } from "@/components/motion/MotionGate";
import { AuthProvider } from "@/src/lib/auth";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { LazyMotion } from "framer-motion";
import React, { useEffect, useState } from "react";
import { createGlobalStyle, ThemeProvider } from "styled-components";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { SiteBackdrop } from "@/components/backgrounds/SiteBackdrop";
import { DarkTheme, LightTheme } from "@/constants/theme";
import { useDocumentTheme } from "@/hooks/useDocumentTheme";
import { useTheme } from "@/hooks/useTheme";

const loadMotionFeatures = () => import("@/utils/animation").then((res) => res.animationFeatures);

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

export default function Providers({ children }: { children: React.ReactNode }) {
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

  // FOUC prevention
  useEffect(() => {
    if (typeof document !== "undefined") {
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
            <ThemeProvider theme={theme}>
              <LazyMotion strict features={loadMotionFeatures}>
                {/* every framer animation is skipped under prefers-reduced-motion */}
                <MotionGate>
                  <GlobalStyle />
                  {/* fixed lava veil behind everything — outside #scroll-container and the intro stage */}
                  <SiteBackdrop />
                  {children}
                </MotionGate>
              </LazyMotion>
            </ThemeProvider>
          </AuthProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </React.StrictMode>
  );
}
