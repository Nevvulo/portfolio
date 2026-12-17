import type { ReactNode } from "react";
import styled, { css, keyframes } from "styled-components";

interface WidgetContainerProps {
  children: ReactNode;
  title?: string;
  icon?: ReactNode;
  headerAction?: ReactNode;
  className?: string;
  variant?: "default" | "live" | "accent";
  fullWidth?: boolean;
  noPadding?: boolean;
}

export function WidgetContainer({
  children,
  title,
  icon,
  headerAction,
  className,
  variant = "default",
  fullWidth,
  noPadding,
}: WidgetContainerProps) {
  return (
    <Container className={className} $variant={variant} $fullWidth={fullWidth}>
      {title && (
        <Header>
          <HeaderLeft>
            {icon && <IconWrapper>{icon}</IconWrapper>}
            <Title>{title}</Title>
          </HeaderLeft>
          {headerAction && <HeaderAction>{headerAction}</HeaderAction>}
        </Header>
      )}
      <Content $noPadding={noPadding}>{children}</Content>
    </Container>
  );
}

const pulse = keyframes`
  0%, 100% {
    box-shadow: 0 0 0 0 color-mix(in srgb, var(--danger) 40%, transparent);
  }
  50% {
    box-shadow: 0 0 0 8px color-mix(in srgb, var(--danger) 0%, transparent);
  }
`;

const Container = styled.div<{ $variant: string; $fullWidth?: boolean }>`
  position: relative;
  background: var(--surface);
  border: 1px solid var(--surface-border);
  border-radius: var(--r-lg);
  box-shadow: var(--surface-shadow);
  overflow: hidden;
  transition: border-color var(--dur-micro) var(--ease-silk);
  display: flex;
  flex-direction: column;

  ${(props) =>
    props.$fullWidth &&
    css`
    grid-column: 1 / -1;
  `}

  ${(props) =>
    props.$variant === "live" &&
    css`
      border-color: color-mix(in srgb, var(--danger) 50%, transparent);
      animation: ${pulse} 2s ease-in-out infinite;
    `}

  ${(props) =>
    props.$variant === "accent" &&
    css`
      border-color: color-mix(in srgb, var(--lilac) 30%, transparent);
    `}

  @media (hover: hover) {
    &:hover {
      border-color: var(--hairline-strong);
    }
  }
`;

const Header = styled.div`
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 20px 0;
`;

const HeaderLeft = styled.div`
  display: flex;
  align-items: center;
  gap: 8px;
`;

const HeaderAction = styled.div`
  display: flex;
  align-items: center;

  a {
    font-size: 13px;
    font-weight: 500;
    color: var(--rose);
    text-decoration: none;
    opacity: 0.9;
    transition: opacity 0.2s var(--ease-silk);

    &:hover {
      opacity: 1;
    }
  }
`;

const IconWrapper = styled.div`
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--rose);

  svg {
    width: 16px;
    height: 16px;
  }
`;

const Title = styled.h3`
  margin: 0;
  /* nav voice: lowercase Fraunces italic, as on the section headers */
  font-family: var(--font-serif-display);
  font-style: italic;
  font-variation-settings: var(--fr-sub);
  font-size: 20px;
  font-weight: 480;
  letter-spacing: -0.01em;
  line-height: 1;
  text-transform: lowercase;
  color: var(--ink);
`;

const Content = styled.div<{ $noPadding?: boolean }>`
  padding: ${(props) => (props.$noPadding ? "0" : "16px 20px 20px")};
  flex: 1;
  overflow: hidden;
`;
