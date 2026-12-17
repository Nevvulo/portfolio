import { Download, Eye, File, FileText, Film, Image, Lock, Package, Play } from "lucide-react";
import Link from "next/link";
import styled from "styled-components";
import { Button } from "@/components/ui/Button";
import { SupporterBadge } from "../badges/supporter-badge";
import { BadgeType } from "../../constants/badges";

type FileType = "pdf" | "video" | "document" | "image" | "archive";
type ContentType = "file" | "article" | "video";
type Visibility = "public" | "members" | "tier1" | "tier2";

export interface VaultItem {
  _id: string;
  type: ContentType;
  title: string;
  description?: string;
  slug: string;
  visibility: Visibility;
  thumbnailUrl?: string;
  fileUrl?: string;
  fileType?: FileType;
  mimeType?: string;
  fileSize?: number;
  coverImage?: string;
  contentType?: string;
  createdAt: number;
  hasAccess: boolean;
}

interface VaultCardProps {
  item: VaultItem;
  onPreview?: (item: VaultItem) => void;
}

// Check if document can be previewed via Google Docs Viewer
function isPreviewableDoc(mimeType?: string): boolean {
  if (!mimeType) return false;
  const previewable = [
    "application/msword",
    "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
    "application/vnd.ms-excel",
    "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
    "application/vnd.ms-powerpoint",
    "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  ];
  return previewable.includes(mimeType);
}

const FILE_TYPE_ICONS: Record<FileType, typeof File> = {
  pdf: FileText,
  video: Film,
  document: File,
  image: Image,
  archive: Package,
};

const VISIBILITY_LABELS: Record<Visibility, string> = {
  public: "Free",
  members: "Members",
  tier1: "Super Legend",
  tier2: "Super Legend II",
};

function VisibilityDisplay({ visibility }: { visibility: Visibility }) {
  if (visibility === "tier1") {
    return <SupporterBadge type={BadgeType.SUPER_LEGEND} showLabel size="small" />;
  }
  if (visibility === "tier2") {
    return <SupporterBadge type={BadgeType.SUPER_LEGEND_2} showLabel size="small" />;
  }
  return (
    <MutedBadge>
      {visibility !== "public" && <Lock size={10} />}
      {VISIBILITY_LABELS[visibility]}
    </MutedBadge>
  );
}

export function VaultCard({ item, onPreview }: VaultCardProps) {
  const isFile = item.type === "file";
  const isVideo = item.type === "video" || item.fileType === "video";
  const isPdf = item.fileType === "pdf";

  const Icon = isFile && item.fileType ? FILE_TYPE_ICONS[item.fileType] : FileText;
  const thumbnail = item.thumbnailUrl || item.coverImage;

  const handleClick = () => {
    if (!item.hasAccess) return;

    if (isFile && onPreview) {
      onPreview(item);
    }
  };

  // For articles/videos, link to the post
  if (!isFile) {
    return (
      <CardLink href={`/learn/${item.slug}`}>
        <Card $hasAccess={item.hasAccess}>
          <CardThumbnail>
            {thumbnail ? (
              <ThumbnailImage src={thumbnail} alt={item.title} />
            ) : (
              <ThumbnailPlaceholder>
                {isVideo ? <Film size={24} /> : <FileText size={24} />}
              </ThumbnailPlaceholder>
            )}
            {isVideo && (
              <PlayOverlay>
                <Play size={28} fill="currentColor" />
              </PlayOverlay>
            )}
            {!item.hasAccess && (
              <LockedOverlay>
                <Lock size={24} />
                <span>Unlock with {VISIBILITY_LABELS[item.visibility]}</span>
              </LockedOverlay>
            )}
          </CardThumbnail>

          <CardContent>
            <CardTitle>{item.title}</CardTitle>
            {item.description && <CardDescription>{item.description}</CardDescription>}
            <CardMeta>
              <TypeBadge $type={item.contentType === "video" ? "video" : "article"}>
                {item.contentType === "video" ? "video" : "article"}
              </TypeBadge>
              <VisibilityWrapper>
                <VisibilityDisplay visibility={item.visibility} />
              </VisibilityWrapper>
            </CardMeta>
          </CardContent>
        </Card>
      </CardLink>
    );
  }

  // For files, use click handler
  return (
    <Card $hasAccess={item.hasAccess} onClick={handleClick} $clickable={item.hasAccess}>
      <CardThumbnail>
        {thumbnail ? (
          <ThumbnailImage src={thumbnail} alt={item.title} />
        ) : (
          <ThumbnailPlaceholder>
            <Icon size={24} />
          </ThumbnailPlaceholder>
        )}
        {isVideo && (
          <PlayOverlay>
            <Play size={28} fill="currentColor" />
          </PlayOverlay>
        )}
        {!item.hasAccess && (
          <LockedOverlay>
            <Lock size={24} />
            <span>Unlock with {VISIBILITY_LABELS[item.visibility]}</span>
          </LockedOverlay>
        )}
      </CardThumbnail>

      <CardContent>
        <CardTitle>{item.title}</CardTitle>
        {item.description && <CardDescription>{item.description}</CardDescription>}
        <CardMeta>
          <TypeBadge $type={item.fileType || "document"}>
            {(item.fileType || "file").toLowerCase()}
          </TypeBadge>
          {item.fileSize && <SizeBadge>{formatFileSize(item.fileSize)}</SizeBadge>}
          <VisibilityWrapper>
            <VisibilityDisplay visibility={item.visibility} />
          </VisibilityWrapper>
        </CardMeta>

        {item.hasAccess && (
          <CardActions>
            {/* the click bubbles to the card, which opens the preview */}
            {(isPdf || isVideo || isPreviewableDoc(item.mimeType)) && (
              <Button variant="ghost" size="sm" title="Preview" icon={<Eye />}>
                Preview
              </Button>
            )}
            {item.fileUrl && (
              <Button
                variant="ghost"
                size="sm"
                href={item.fileUrl}
                download
                target="_blank"
                title="Download"
                icon={<Download />}
                onClick={(e) => e.stopPropagation()}
              >
                Download
              </Button>
            )}
          </CardActions>
        )}
      </CardContent>
    </Card>
  );
}

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

const CardLink = styled(Link)`
  display: block;
  height: 100%;
  text-decoration: none;
  color: inherit;
`;

const CardThumbnail = styled.div`
  position: relative;
  aspect-ratio: 16 / 9;
  border-radius: var(--r-md);
  overflow: hidden;
  isolation: isolate;
  background: var(--bg-deep);
`;

const ThumbnailImage = styled.img`
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
  transition: transform 600ms var(--ease-silk);
`;

const PlayOverlay = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(20, 11, 23, 0.32);
  color: var(--paper);
  opacity: 0;
  transition: opacity var(--dur-micro) var(--ease-silk);
`;

/* the card recipe (spec §7.5): surface, hairline, static shadow, no backdrop-filter */
const Card = styled.div<{ $hasAccess: boolean; $clickable?: boolean }>`
  position: relative;
  height: 100%;
  padding: 10px;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  border-radius: var(--r-lg);
  box-shadow: var(--surface-shadow);
  transition: transform 420ms var(--ease-silk);
  cursor: ${(p) => (p.$clickable ? "pointer" : "default")};
  opacity: ${(p) => (p.$hasAccess ? 1 : 0.8)};

  /* highlight border, pre-painted; only its opacity animates */
  &::after {
    content: "";
    position: absolute;
    inset: -1px;
    border-radius: inherit;
    border: 1px solid color-mix(in srgb, var(--rose) 45%, transparent);
    box-shadow: 0 22px 44px -26px var(--glow-rose);
    opacity: 0;
    transition: opacity var(--dur-hover) var(--ease-silk);
    pointer-events: none;
  }

  ${CardLink}:focus-visible &::after {
    opacity: 1;
  }

  @media (hover: hover) {
    &:hover {
      transform: translateY(-4px);
    }

    &:hover::after,
    &:hover ${PlayOverlay} {
      opacity: 1;
    }

    &:hover ${ThumbnailImage} {
      transform: scale(1.03);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    &,
    &:hover,
    &:hover ${ThumbnailImage} {
      transform: none;
    }
  }
`;

const ThumbnailPlaceholder = styled.div`
  width: 100%;
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  background: color-mix(in srgb, var(--lilac) 12%, transparent);
  color: color-mix(in srgb, var(--lilac) 70%, transparent);
`;

/* sits on the thumbnail, so it keeps the photo-overlay colours in both modes */
const LockedOverlay = styled.div`
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 8px;
  background: rgba(20, 11, 23, 0.72);
  color: var(--paper);

  span {
    font-family: var(--font-sans);
    font-size: 13px;
    font-weight: 500;
    opacity: 0.86;
  }
`;

const CardContent = styled.div`
  padding: 14px 6px 6px;
`;

const CardTitle = styled.h3`
  margin: 0 0 6px;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: 20px;
  font-weight: 560;
  letter-spacing: -0.01em;
  line-height: 1.2;
  color: var(--ink);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const CardDescription = styled.p`
  margin: 0 0 12px;
  font-family: var(--font-sans);
  font-size: 14.5px;
  line-height: 1.5;
  color: var(--ink-muted);
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
`;

const CardMeta = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  align-items: center;
`;

const pill = `
  display: inline-flex;
  align-items: center;
  gap: 4px;
  height: 22px;
  padding: 0 9px;
  border-radius: var(--r-pill);
  font-family: var(--font-sans);
  font-size: 11px;
  font-weight: 600;
  line-height: 1;
  text-transform: lowercase;
`;

/* §7.5 pastel pills by file type; mint has no token, so its spec values live here */
const TYPE_TONES: Record<string, string> = {
  lilac: `
    color: var(--lilac);
    background: color-mix(in srgb, var(--lilac) 14%, transparent);
  `,
  rose: `
    color: var(--rose);
    background: color-mix(in srgb, var(--rose-fill) 14%, transparent);
  `,
  mint: `
    color: var(--mint);
    background: rgba(159, 227, 199, 0.14);

    [data-theme="light"] & {
      color: var(--mint);
      background: rgba(30, 107, 82, 0.1);
    }
  `,
  honey: `
    color: var(--honey);
    background: color-mix(in srgb, var(--honey-fill) 18%, transparent);
  `,
};

const toneForType = (type: string) => {
  switch (type) {
    case "video":
      return TYPE_TONES.rose;
    case "image":
      return TYPE_TONES.mint;
    case "archive":
      return TYPE_TONES.honey;
    default:
      return TYPE_TONES.lilac;
  }
};

const TypeBadge = styled.span<{ $type: string }>`
  ${pill}
  ${(p) => toneForType(p.$type)}
`;

const SizeBadge = styled.span`
  font-family: var(--font-sans);
  font-size: 12px;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--ink-muted);
`;

const MutedBadge = styled.span`
  ${pill}
  color: var(--ink-muted);
  border: 1px solid var(--hairline-strong);
`;

const VisibilityWrapper = styled.div`
  margin-left: auto;
`;

const CardActions = styled.div`
  display: flex;
  gap: 8px;
  margin-top: 14px;
  padding-top: 14px;
  border-top: 1px solid var(--hairline);
`;
