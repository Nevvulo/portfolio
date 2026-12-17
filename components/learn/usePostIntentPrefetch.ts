"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";
import { preload } from "react-dom";
import { ARTICLE_FONTS_URL } from "@/lib/theme-boot";

/**
 * Post links keep `prefetch={false}` so a grid of cards doesn't fetch every
 * post as it scrolls into view. That also turns off Next's hover prefetch, so
 * this brings it back: on hover, touch or focus it prefetches the post's route
 * and preloads the article font stylesheet. The post page renders that
 * stylesheet with `precedence`, which holds the navigation until it loads, so
 * warming it here removes a Google Fonts round trip from the click.
 *
 * Returns a function that gives the handlers for one href, so it also works
 * inside a list's map.
 */
export function usePostIntentPrefetch() {
  const router = useRouter();
  return useCallback(
    (href: string) => {
      const warm = () => {
        router.prefetch(href);
        preload(ARTICLE_FONTS_URL, { as: "style" });
      };
      return { onMouseEnter: warm, onTouchStart: warm, onFocus: warm };
    },
    [router],
  );
}
