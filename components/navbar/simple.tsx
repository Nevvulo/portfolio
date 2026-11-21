"use client";

import type { PropsWithChildren } from "react";
import styled from "styled-components";
import { PageHeader } from "@/components/editorial/PageHeader";
import type { NavbarProps } from ".";
import { SiteNav } from "./SiteNav";

type SimpleNavbarProps = Omit<NavbarProps, "title"> & { title?: string; backRoute?: string };

/**
 * The navbar for every non-home page. Its API is unchanged so the existing
 * call sites keep working; it now renders the fixed SiteNav (page variant)
 * plus an in-flow spacer.
 *
 * `title` renders a PageHeader (legal and admin pages). Public pages never
 * pass `title` — they render their own PageHeader, so there is never a
 * double title.
 */
export function SimpleNavbar({ title, backRoute, children }: PropsWithChildren<SimpleNavbarProps>) {
  return (
    <>
      <SiteNav variant="page" backRoute={backRoute} />
      <NavSpacer aria-hidden="true" />
      {title && <PageHeader title={title} />}
      {children && <ChildrenContainer>{children}</ChildrenContainer>}
    </>
  );
}

/** Holds the fixed bar's height in the document flow */
const NavSpacer = styled.div`
  flex: none;
  width: 100%;
  height: calc(72px + env(safe-area-inset-top, 0px));
`;

const ChildrenContainer = styled.div`
  width: min(100% - 2 * var(--gutter), var(--col-wide));
  margin: 0 auto;
`;
