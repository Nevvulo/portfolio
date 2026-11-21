"use client";

import type React from "react";
import { SimpleNavbar } from "./simple";

export { SiteNav, type SiteNavProps } from "./SiteNav";
export { SimpleNavbar } from "./simple";

export type NavbarProps = {
  title: string;
  route?: string;
  style?: React.CSSProperties;
};

/**
 * Legacy titled navbar. Kept for API compatibility; it is now the page
 * SiteNav with a back link to `route` and the title as a PageHeader.
 */
export function Navbar({ title, route = "/", style }: NavbarProps) {
  return (
    <div style={style}>
      <SimpleNavbar title={title} backRoute={route} />
    </div>
  );
}
