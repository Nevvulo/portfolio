import { m } from "framer-motion";
import type { LucideIcon } from "lucide-react";
import styled from "styled-components";

interface ToolbarButtonProps {
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  isActive?: boolean;
  disabled?: boolean;
  variant?: "default" | "danger";
  badge?: number;
  onMouseEnter?: () => void;
  onMouseLeave?: () => void;
}

export function ToolbarButton({
  icon: Icon,
  label,
  onClick,
  isActive = false,
  disabled = false,
  variant = "default",
  badge,
  onMouseEnter,
  onMouseLeave,
}: ToolbarButtonProps) {
  return (
    <ButtonContainer
      onClick={disabled ? undefined : onClick}
      onMouseEnter={onMouseEnter}
      onMouseLeave={onMouseLeave}
      $isActive={isActive}
      $disabled={disabled}
      $variant={variant}
      whileHover={disabled ? undefined : { scale: 1.08 }}
      whileTap={disabled ? undefined : { scale: 0.95 }}
      title={label}
      aria-label={label}
      aria-disabled={disabled}
    >
      <Icon size={18} />
      {badge !== undefined && badge > 0 && <Badge>{badge > 99 ? "99+" : badge}</Badge>}
    </ButtonContainer>
  );
}

const ButtonContainer = styled(m.button)<{
  $isActive: boolean;
  $disabled: boolean;
  $variant: "default" | "danger";
}>`
  display: flex;
  align-items: center;
  justify-content: center;
  position: relative;
  width: 40px;
  height: 40px;
  border: none;
  border-radius: var(--r-sm);
  cursor: ${(props) => (props.$disabled ? "not-allowed" : "pointer")};
  transition:
    color var(--dur-micro) var(--ease-silk),
    border-color var(--dur-micro) var(--ease-silk),
    background-color var(--dur-micro) var(--ease-silk);

  background: ${(props) => {
    if (props.$disabled) return "color-mix(in srgb, var(--bg-raised) 94%, transparent)";
    if (props.$isActive) {
      return props.$variant === "danger"
        ? "color-mix(in srgb, var(--danger) 20%, transparent)"
        : "color-mix(in srgb, var(--rose-fill) 20%, transparent)";
    }
    return "color-mix(in srgb, var(--bg-raised) 94%, transparent)";
  }};

  border: 1px solid
    ${(props) => {
      if (props.$isActive) {
        return props.$variant === "danger"
          ? "color-mix(in srgb, var(--danger) 40%, transparent)"
          : "color-mix(in srgb, var(--rose) 55%, transparent)";
      }
      return "var(--hairline)";
    }};

  color: ${(props) => {
    if (props.$disabled) return "var(--ink-faint)";
    if (props.$isActive) {
      return props.$variant === "danger" ? "#ef4444" : "var(--rose)";
    }
    return "var(--ink-muted)";
  }};

  &:hover:not([aria-disabled="true"]) {
    background: ${(props) =>
      props.$variant === "danger"
        ? "color-mix(in srgb, var(--danger) 15%, transparent)"
        : "color-mix(in srgb, var(--rose-fill) 15%, transparent)"};
    border-color: ${(props) =>
      props.$variant === "danger"
        ? "color-mix(in srgb, var(--danger) 30%, transparent)"
        : "color-mix(in srgb, var(--rose) 45%, transparent)"};
    color: ${(props) => (props.$variant === "danger" ? "#ef4444" : "var(--rose)")};
  }
`;

const Badge = styled.span`
  position: absolute;
  top: -4px;
  right: -4px;
  min-width: 18px;
  height: 18px;
  padding: 0 5px;
  background: var(--rose-fill);
  border-radius: var(--r-pill);
  font-family: var(--font-sans);
  font-size: 10px;
  font-weight: 600;
  font-variant-numeric: tabular-nums;
  color: var(--on-candy);
  display: flex;
  align-items: center;
  justify-content: center;
`;
