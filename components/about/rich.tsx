"use client";

import { Fragment, type ElementType, type ReactNode } from "react";
import { Highlight } from "@/components/decor/Highlight";
import { TextLink } from "@/components/ui/TextLink";
import { Num } from "./typography";

/** **bold**, ==highlight==, [label](href), {{number}} */
const TOKEN = /(\*\*[^*]+\*\*|==[^=]+==|\[[^\]]+\]\([^)\s]+\)|\{\{[^}]+\}\})/g;
const LINK = /^\[([^\]]+)\]\(([^)\s]+)\)$/;

type Wrapper = ElementType<{ children?: ReactNode }>;

/**
 * Renders the tiny inline markup used by constants/info.ts. Unknown syntax is
 * left as plain text, so a typo shows up on the page rather than crashing it.
 */
export function rich(text: string, overrides: { strong?: Wrapper } = {}): ReactNode {
  const Strong: Wrapper = overrides.strong ?? "strong";
  return text.split(TOKEN).map((part, i) => {
    const key = `${i}-${part}`;
    if (part.startsWith("**") && part.endsWith("**") && part.length > 4) {
      return <Strong key={key}>{part.slice(2, -2)}</Strong>;
    }
    if (part.startsWith("==") && part.endsWith("==") && part.length > 4) {
      return <Highlight key={key}>{part.slice(2, -2)}</Highlight>;
    }
    if (part.startsWith("{{") && part.endsWith("}}")) {
      return <Num key={key}>{part.slice(2, -2)}</Num>;
    }
    const link = LINK.exec(part);
    if (link) {
      return (
        <TextLink key={key} href={link[2] as string}>
          {link[1]}
        </TextLink>
      );
    }
    return <Fragment key={key}>{part}</Fragment>;
  });
}
