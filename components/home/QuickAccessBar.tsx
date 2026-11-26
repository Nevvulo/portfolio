import { useQuery as useRQ } from "@tanstack/react-query";
import { Boxes, Compass, Download, Newspaper, UserCircle } from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import styled from "styled-components";
import { getMe } from "@/src/db/client/me";
import loungeIcon from "../../assets/img/lounge.png";

export function QuickAccessBar() {
  const { data: user } = useRQ({
    queryKey: ["me"],
    queryFn: () => getMe(),
    staleTime: 30_000,
  });
  const hasTier1Access = user?.tier === "tier1" || user?.tier === "tier2";

  return (
    <Wrapper>
      <ScrollContainer>
        <ShortcutLink href="https://lounge.nev.so" target="_blank" rel="noopener noreferrer">
          <ShortcutCard>
            <Image src={loungeIcon} alt="Lounge" width={18} height={18} style={{ flexShrink: 0 }} />
            <ShortcutInfo>
              <ShortcutLabel>nevulounge</ShortcutLabel>
              <ShortcutDesc>Fediverse community</ShortcutDesc>
            </ShortcutInfo>
          </ShortcutCard>
        </ShortcutLink>

        <ShortcutLink href="/learn">
          <ShortcutCard>
            <Compass size={18} />
            <ShortcutInfo>
              <ShortcutLabel>explore</ShortcutLabel>
              <ShortcutDesc>Browse all content</ShortcutDesc>
            </ShortcutInfo>
          </ShortcutCard>
        </ShortcutLink>

        <ShortcutLink href="/projects">
          <ShortcutCard>
            <Boxes size={18} />
            <ShortcutInfo>
              <ShortcutLabel>projects</ShortcutLabel>
              <ShortcutDesc>Apps & games</ShortcutDesc>
            </ShortcutInfo>
          </ShortcutCard>
        </ShortcutLink>

        <ShortcutLink href="/learn?filter=news">
          <ShortcutCard>
            <Newspaper size={18} />
            <ShortcutInfo>
              <ShortcutLabel>news</ShortcutLabel>
              <ShortcutDesc>Latest updates</ShortcutDesc>
            </ShortcutInfo>
          </ShortcutCard>
        </ShortcutLink>

        <ShortcutLink href="/account">
          <ShortcutCard>
            <UserCircle size={18} />
            <ShortcutInfo>
              <ShortcutLabel>account</ShortcutLabel>
              <ShortcutDesc>Settings & profile</ShortcutDesc>
            </ShortcutInfo>
          </ShortcutCard>
        </ShortcutLink>

        {hasTier1Access && (
          <ShortcutLink href="/vault">
            <ShortcutCard>
              <Download size={18} />
              <ShortcutInfo>
                <ShortcutLabel>vault</ShortcutLabel>
                <ShortcutDesc>Downloads & assets</ShortcutDesc>
              </ShortcutInfo>
            </ShortcutCard>
          </ShortcutLink>
        )}
      </ScrollContainer>
    </Wrapper>
  );
}

const Wrapper = styled.div`
  position: relative;
  overflow: hidden;
`;

const ScrollContainer = styled.div`
  display: flex;
  gap: 10px;
  overflow-x: auto;
  scroll-snap-type: x mandatory;
  -webkit-overflow-scrolling: touch;
  scrollbar-width: none;
  padding-right: 40px;

  &::-webkit-scrollbar {
    display: none;
  }

  /* the row fades out at the right edge over whatever is behind it (the veil) */
  @media (max-width: 800px) {
    -webkit-mask-image: linear-gradient(to right, black calc(100% - 48px), transparent);
    mask-image: linear-gradient(to right, black calc(100% - 48px), transparent);
  }
`;

const ShortcutLink = styled(Link)`
  text-decoration: none;
  scroll-snap-align: start;
  flex-shrink: 0;
  border-radius: 999px;
`;

const ShortcutCard = styled.div<{ $locked?: boolean }>`
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px 10px 14px;
  background: var(--glass-fill);
  border: 1px solid var(--glass-border);
  box-shadow: var(--glass-inset);
  border-radius: 999px;
  transition:
    background-color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk);
  opacity: ${(props) => (props.$locked ? 0.5 : 1)};
  white-space: nowrap;
  color: var(--ink);

  svg {
    width: 18px;
    height: 18px;
    flex-shrink: 0;
    opacity: 0.85;
  }

  @media (hover: hover) {
    &:hover {
      background: color-mix(in srgb, var(--rose-fill) 6%, transparent);
      border-color: color-mix(in srgb, var(--rose) 40%, transparent);
    }
  }

  @media (max-width: 480px) {
    padding: 8px 12px;
    gap: 8px;
  }
`;

const ShortcutInfo = styled.div`
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
`;

/* nav voice (spec §9.7): lowercase Fraunces italic, at label size */
const ShortcutLabel = styled.span<{ $locked?: boolean }>`
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: 16px;
  font-weight: 480;
  letter-spacing: -0.01em;
  line-height: 1;
  text-transform: lowercase;
  color: ${(props) => (props.$locked ? "var(--ink-faint)" : "var(--ink)")};
`;

const ShortcutDesc = styled.span<{ $locked?: boolean }>`
  font-family: var(--font-sans);
  font-size: 11px;
  color: ${(props) => (props.$locked ? "var(--ink-faint)" : "var(--ink-muted)")};
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
`;
