import type { MouseEvent, ReactNode } from "react";
import { useCallback } from "react";
import { useWidgetTracker } from "../../../hooks/useWidgetTracker";

interface WidgetTrackerProps {
  widgetId: string;
  children: ReactNode;
}

/**
 * Tracks meaningful interactions within a widget area.
 * Only fires on clicks that hit a link (<a>) or button (<button>),
 * preventing spam-clicks on empty space from inflating counts.
 */
export function WidgetTracker({ widgetId, children }: WidgetTrackerProps) {
  const trackInteraction = useWidgetTracker(widgetId);

  const handleClick = useCallback(
    (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      const meaningful = target.closest("a, button");
      if (meaningful) {
        trackInteraction();
      }
    },
    [trackInteraction],
  );

  return (
    // biome-ignore lint/a11y/noStaticElementInteractions: delegated click tracking only; the actual interactive targets are the child <a>/<button> elements (keyboard activation of those dispatches click and bubbles here)
    <div role="presentation" onClick={handleClick} style={{ height: "100%" }}>
      {children}
    </div>
  );
}
