"use client";

// Small avatar menu (replacement for Clerk's <UserButton>). Accepts the Clerk
// props the codebase already passes (afterSignOutUrl, appearance.elements.avatarBox
// size, <UserButton.MenuItems>/<UserButton.Link>) so call sites stay unchanged.

import Link from "next/link";
import type React from "react";
import { useEffect, useId, useRef, useState } from "react";
import styled from "styled-components";
import { signOut, useUser } from "./client";

type Size = number | string | undefined;

interface UserButtonProps {
  children?: React.ReactNode;
  /** Avatar diameter in px. Defaults to appearance.elements.avatarBox.width, then 32. */
  size?: number;
  /** Clerk-compat; sign-out always lands on the WorkOS sign-out redirect. */
  afterSignOutUrl?: string;
  /** Clerk-compat; only `elements.avatarBox.width` is read. */
  appearance?: {
    elements?: { avatarBox?: { width?: Size; height?: Size } } & Record<string, unknown>;
  };
}

interface MenuLinkProps {
  href: string;
  label: string;
  labelIcon?: React.ReactNode;
}

function toPx(value: Size, fallback: number) {
  if (typeof value === "number") return value;
  if (typeof value === "string") {
    const n = Number.parseFloat(value);
    if (Number.isFinite(n)) return n;
  }
  return fallback;
}

function initialsOf(name: string | null | undefined, email: string | null | undefined) {
  const source = (name || email || "?").trim();
  const parts = source.split(/[\s@._-]+/).filter(Boolean);
  return ((parts[0]?.[0] ?? "?") + (parts[1]?.[0] ?? "")).toUpperCase();
}

function MenuItems({ children }: { children?: React.ReactNode }) {
  return <>{children}</>;
}

function MenuLink({ href, label, labelIcon }: MenuLinkProps) {
  return (
    <MenuItem as={Link} href={href} role="menuitem">
      {labelIcon ? <Icon aria-hidden>{labelIcon}</Icon> : null}
      {label}
    </MenuItem>
  );
}

export function UserButton({ children, size, appearance }: UserButtonProps) {
  const { user, isSignedIn } = useUser();
  const [open, setOpen] = useState(false);
  const rootRef = useRef<HTMLDivElement>(null);
  const menuId = useId();
  const px = size ?? toPx(appearance?.elements?.avatarBox?.width, 32);

  useEffect(() => {
    if (!open) return;
    const onPointer = (e: PointerEvent) => {
      if (!rootRef.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("pointerdown", onPointer);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("pointerdown", onPointer);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  if (!isSignedIn || !user) return null;

  const name = user.fullName || user.username || user.email;

  return (
    <Root ref={rootRef}>
      <AvatarButton
        type="button"
        $size={px}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        aria-label="Account menu"
        onClick={() => setOpen((v) => !v)}
      >
        {user.imageUrl ? (
          // biome-ignore lint/performance/noImgElement: tiny remote avatar, no layout benefit from next/image
          <img src={user.imageUrl} alt="" width={px} height={px} referrerPolicy="no-referrer" />
        ) : (
          <Initials $size={px}>{initialsOf(user.fullName, user.email)}</Initials>
        )}
      </AvatarButton>

      {open && (
        <Menu id={menuId} role="menu" onClick={() => setOpen(false)}>
          <Identity>
            {name && <IdentityName>{name}</IdentityName>}
            {user.email && user.email !== name && <IdentityEmail>{user.email}</IdentityEmail>}
          </Identity>
          {children ?? <MenuLink href="/account" label="Account" />}
          <MenuItem as="button" type="button" role="menuitem" onClick={() => void signOut()}>
            Sign out
          </MenuItem>
        </Menu>
      )}
    </Root>
  );
}

UserButton.MenuItems = MenuItems;
UserButton.Link = MenuLink;

const Root = styled.div`
  position: relative;
  display: inline-flex;
`;

const AvatarButton = styled.button<{ $size: number }>`
  width: ${(p) => p.$size}px;
  height: ${(p) => p.$size}px;
  padding: 0;
  border: 1px solid var(--surface-border);
  border-radius: 50%;
  overflow: hidden;
  background: var(--surface);
  cursor: pointer;
  transition: box-shadow var(--dur-hover, 160ms) var(--ease-silk, ease);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }

  &:hover {
    box-shadow: 0 0 0 3px var(--rose-fill);
  }

  &:focus-visible {
    outline: 2px solid var(--focus);
    outline-offset: 2px;
  }
`;

const Initials = styled.span<{ $size: number }>`
  display: grid;
  place-items: center;
  width: 100%;
  height: 100%;
  font-family: var(--font-sans);
  font-size: ${(p) => Math.max(10, Math.round(p.$size * 0.38))}px;
  font-weight: var(--font-weight-semibold, 600);
  color: var(--ink);
`;

const Menu = styled.div`
  position: absolute;
  top: calc(100% + 8px);
  right: 0;
  z-index: 1000;
  min-width: 200px;
  padding: 6px;
  border: 1px solid var(--surface-border);
  border-radius: var(--r-md);
  background: var(--menu-fill, var(--surface));
  box-shadow: var(--surface-shadow);
  backdrop-filter: blur(14px);
  display: flex;
  flex-direction: column;
`;

const Identity = styled.div`
  padding: 8px 10px 10px;
  margin-bottom: 4px;
  border-bottom: 1px solid var(--hairline);
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
`;

const IdentityName = styled.span`
  font-family: var(--font-sans);
  font-size: 14px;
  font-weight: var(--font-weight-medium, 500);
  color: var(--ink);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const IdentityEmail = styled.span`
  font-family: var(--font-sans);
  font-size: 12px;
  color: var(--ink-muted);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
`;

const MenuItem = styled.a`
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  border-radius: var(--r-sm);
  background: transparent;
  font-family: var(--font-sans);
  font-size: 14px;
  color: var(--ink);
  text-align: left;
  text-decoration: none;
  cursor: pointer;

  &:hover,
  &:focus-visible {
    background: var(--rose-fill);
    outline: none;
  }
`;

const Icon = styled.span`
  display: inline-flex;
  color: var(--ink-muted);
`;
