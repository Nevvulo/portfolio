import { AnimatePresence, m } from "framer-motion";
import { type PropsWithChildren, useRef } from "react";

interface AnimatedRoutesProps {
  exitBeforeEnter?: boolean;
  initial?: boolean;
  currentRoute: string;
  skipAnimation?: boolean;
}

export function AnimatedRoutes({
  children,
  exitBeforeEnter: _exitBeforeEnter = true,
  currentRoute,
  skipAnimation = false,
}: PropsWithChildren<AnimatedRoutesProps>) {
  const isFirstRender = useRef(true);
  const shouldSkipInitial = isFirstRender.current;
  isFirstRender.current = false;

  const isHomepage = currentRoute === "/" || currentRoute === "";

  // Homepage uses custom scroll snap in #scroll-container
  // Other pages use native html scroll (overflow handled in globals.css)
  const scrollStyle = isHomepage
    ? {
        height: "100vh",
        scrollSnapType: "y mandatory",
        scrollBehavior: "smooth" as const,
      }
    : {
        minHeight: "100%",
      };

  if (skipAnimation) {
    return (
      // biome-ignore lint/correctness/useUniqueElementIds: fixed id looked up via getElementById by scroll code across the app
      <div
        id="scroll-container"
        style={scrollStyle}
        className={isHomepage ? "homepage-scroll" : ""}
      >
        {children}
      </div>
    );
  }

  return (
    <AnimatePresence mode="wait" initial={false}>
      {/* biome-ignore lint/correctness/useUniqueElementIds: fixed id looked up via getElementById by scroll code across the app */}
      <m.div
        key={currentRoute}
        id="scroll-container"
        className={isHomepage ? "homepage-scroll" : ""}
        initial={shouldSkipInitial ? false : { opacity: 0, y: 8 }}
        animate={{
          opacity: 1,
          y: 0,
          transition: {
            duration: 0.25,
            ease: [0.25, 0.1, 0.25, 1.0],
          },
        }}
        exit={{
          opacity: 0,
          y: -8,
          transition: {
            duration: 0.15,
            ease: [0.6, 0.04, 0.98, 0.34],
          },
        }}
        style={scrollStyle}
      >
        {children}
      </m.div>
    </AnimatePresence>
  );
}
