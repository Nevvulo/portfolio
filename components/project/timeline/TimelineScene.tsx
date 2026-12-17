import { Html, PerspectiveCamera, Text } from "@react-three/drei";
import { Canvas, type ThreeEvent, useFrame, useThree } from "@react-three/fiber";
import { Suspense, useRef } from "react";
import styled from "styled-components";
import * as THREE from "three";
import { reducedMotion } from "@/lib/motion";
import type { Project } from "@/src/db/types";

type ProjectTimeline = {
  startYear: number;
  endYear?: number;
  startMonth?: number;
  endMonth?: number;
};

interface TimelineSceneProps {
  projects: Project[];
  timelineYears: number[];
  scrollProgress: number;
  onProjectClick: (project: Project) => void;
  onScrollChange?: (progress: number) => void;
  isMobile?: boolean;
  isLandscape?: boolean;
}

// HTML-based project card that looks like the original
function HtmlProjectCard({
  project,
  position,
  isActive,
  index,
  onClick,
  animationProgress = 1,
  isMobile = false,
  isLandscape = false,
}: {
  project: Project;
  position: [number, number, number];
  isActive: boolean;
  index: number;
  onClick: () => void;
  animationProgress?: number; // 0 = hidden, 1 = fully visible
  isMobile?: boolean;
  isLandscape?: boolean;
}) {
  // Responsive card width - increased for better mobile readability
  const cardWidth = isMobile
    ? isLandscape
      ? "500px" // Mobile landscape
      : "340px" // Mobile portrait
    : "550px"; // Desktop

  // Responsive distance factor (how 3D depth affects size) - higher = bigger
  const distanceFactor = isMobile ? (isLandscape ? 2.7 : 2.5) : 3.2;
  const groupRef = useRef<THREE.Group>(null);
  const targetPos = useRef({ x: position[0], y: position[1], z: position[2] });

  // Update target when position prop changes
  targetPos.current = { x: position[0], y: position[1], z: position[2] };

  useFrame((state) => {
    if (groupRef.current) {
      // Very subtle floating (reduced amplitude)
      const floatY = reducedMotion()
        ? 0
        : Math.sin(state.clock.elapsedTime * 0.4 + index * 1.2) * 0.015;

      // Track the scroll-driven position directly — the page already smooths
      // scrollProgress with its own lerp, so a second lerp here just adds lag
      groupRef.current.position.set(
        targetPos.current.x,
        targetPos.current.y + floatY,
        targetPos.current.z,
      );
    }
  });

  const timeline = project.timeline as ProjectTimeline;
  const timelineText = timeline.endYear
    ? `${timeline.startYear} – ${timeline.endYear}`
    : `${timeline.startYear} – now`;

  return (
    <group ref={groupRef} position={position}>
      <Html
        transform
        distanceFactor={distanceFactor}
        position={[0, 0, 0]}
        // Keep cards below the overlay UI (z 10+) and ProjectExpanded (z 100);
        // drei's default range is ~16.7M which floats cards above everything
        zIndexRange={[5, 0]}
        style={{
          width: cardWidth,
          pointerEvents: animationProgress > 0.5 ? "auto" : "none",
          opacity: animationProgress,
        }}
      >
        <CardShell $isActive={isActive}>
          <CardContainer $background={project.background} onClick={onClick}>
            <CardContent>
              {project.logoUrl && project.logoWidth && project.logoHeight ? (
                project.logoIncludesName ? (
                  <CardLogo>
                    {/* biome-ignore lint/performance/noImgElement: native img for Safari compatibility inside drei Html */}
                    <img
                      src={project.logoUrl}
                      width={Math.min(project.logoWidth, 180)}
                      height={Math.min(project.logoHeight, 180)}
                      alt={`${project.name} Logo`}
                      loading="eager"
                      style={{
                        objectFit: "contain",
                        filter: "drop-shadow(0px 4px 8px rgba(0,0,0,0.6))",
                        maxWidth: "100%",
                        height: "auto",
                      }}
                      onError={(e) => {
                        // Hide broken image and show fallback
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                  </CardLogo>
                ) : (
                  <CardLogoWithTitle>
                    {/* biome-ignore lint/performance/noImgElement: native img for Safari compatibility inside drei Html */}
                    <img
                      src={project.logoUrl}
                      width={Math.min(project.logoWidth, 48)}
                      height={Math.min(project.logoHeight, 48)}
                      alt={`${project.name} Logo`}
                      loading="eager"
                      style={{
                        objectFit: "contain",
                        filter: "drop-shadow(0px 4px 8px rgba(0,0,0,0.6))",
                        maxWidth: "100%",
                        height: "auto",
                      }}
                      onError={(e) => {
                        (e.target as HTMLImageElement).style.display = "none";
                      }}
                    />
                    <CardTitle>{project.name}</CardTitle>
                  </CardLogoWithTitle>
                )
              ) : (
                <CardTitle>{project.name}</CardTitle>
              )}
              <CardBottomRow>
                <CardSubtitle>{project.shortDescription}</CardSubtitle>
                <TimelineBadge>{timelineText}</TimelineBadge>
              </CardBottomRow>
            </CardContent>
          </CardContainer>
        </CardShell>
      </Html>
    </group>
  );
}

// Styled components for the HTML card.
// drei's <Html> renders these in its own React root (no styled-components
// theme), but in the DOM they sit inside /work's dark-locked subtree, so the
// CSS tokens resolve to their dark values.

/**
 * Carries the card's lift and its rose glow + ring. Both are pre-painted on
 * pseudo-elements and faded with opacity, so hover never animates box-shadow.
 */
const CardShell = styled.div<{ $isActive: boolean }>`
  position: relative;
  border-radius: 20px;
  transform: ${(props) => (props.$isActive ? "scale(1.02)" : "scale(1)")};
  transition: transform var(--dur-hover) var(--ease-silk);

  &::before,
  &::after {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: inherit;
    pointer-events: none;
    transition: opacity var(--dur-hover) var(--ease-silk);
  }

  /* glow, under the card */
  &::before {
    box-shadow:
      0 24px 60px -12px var(--glow-rose),
      0 10px 24px rgba(6, 2, 8, 0.35);
    opacity: ${(props) => (props.$isActive ? 0.7 : 0)};
  }

  /* ring, over the card's hairline border */
  &::after {
    z-index: 2;
    border: 2px solid color-mix(in srgb, var(--rose) 55%, transparent);
    opacity: ${(props) => (props.$isActive ? 0.8 : 0)};
  }

  @media (max-width: 767px) {
    border-radius: var(--r-md);
  }

  @media (hover: hover) {
    &:hover {
      transform: translateY(-8px) scale(1.05);
    }

    &:hover::before,
    &:hover::after {
      opacity: 1;
    }
  }

  /* Touch devices get a press instead of a hover */
  @media (hover: none) {
    &:active {
      transform: scale(0.98);
    }
  }

  @media (prefers-reduced-motion: reduce) {
    transform: none;

    &:hover,
    &:active {
      transform: none;
    }
  }
`;

const CardContainer = styled.div<{ $background: string }>`
  position: relative;
  background: ${(props) => props.$background};
  border-radius: inherit;
  padding: 1.5rem 2rem;
  height: 160px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  cursor: pointer;
  box-shadow:
    0 10px 30px rgba(6, 2, 8, 0.45),
    0 4px 10px rgba(6, 2, 8, 0.3);
  border: 2px solid var(--hairline);

  /* Mobile responsive - increased height for better readability */
  @media (max-width: 767px) {
    padding: 1.25rem 1.5rem;
    height: 140px;
  }

  h1 {
    color: white;
    margin: 0;
    font-size: 1.6rem;
    font-weight: 600;

    @media (max-width: 767px) {
      font-size: 1.2rem;
    }
  }

  p {
    color: rgba(255, 255, 255, 0.9);
    margin: 0.5rem 0 0;
    font-size: 1rem;
    line-height: 1.5;

    @media (max-width: 767px) {
      font-size: 0.85rem;
      margin: 0.25rem 0 0;
    }
  }
`;

const CardContent = styled.div`
  position: relative;
  z-index: 1;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  flex: 1;
  gap: 0.5rem;

  @media (max-width: 767px) {
    gap: 0.25rem;
  }
`;

const CardBottomRow = styled.div`
  display: flex;
  flex-direction: row;
  align-items: flex-end;
  justify-content: space-between;
  gap: 1rem;

  @media (max-width: 767px) {
    gap: 0.5rem;
  }
`;

const CardLogo = styled.div`
  display: flex;
  align-items: flex-start;

  @media (max-width: 767px) {
    img {
      max-width: 120px !important;
      max-height: 40px !important;
      width: auto !important;
      height: auto !important;
    }
  }
`;

const CardLogoWithTitle = styled.div`
  display: flex;
  flex-direction: row;
  align-items: center;
  gap: 0.75rem;

  @media (max-width: 767px) {
    gap: 0.5rem;

    img {
      max-width: 24px !important;
      max-height: 24px !important;
      width: auto !important;
      height: auto !important;
    }
  }
`;

/* Card-title recipe (spec §7.5): Fraunces roman, SOFT 50, weight 560. White, since it sits on the brand gradient */
const CardTitle = styled.h2`
  color: white;
  font-family: var(--font-serif-display);
  font-variation-settings: "SOFT" 50;
  font-size: 2.25rem;
  font-weight: 560;
  letter-spacing: -0.015em;
  line-height: 1.05;
  margin: 0;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.3);

  @media (max-width: 767px) {
    font-size: 1.4rem;
  }
`;

const CardSubtitle = styled.p`
  color: white;
  font-size: 1rem;
  font-weight: 500;
  line-height: 1.3;
  margin: 0;
  opacity: 0.9;
  text-shadow: 0 1px 2px rgba(0, 0, 0, 0.3);
  flex: 1;

  @media (max-width: 767px) {
    font-size: 0.9rem;
    line-height: 1.3;
    display: -webkit-box;
    -webkit-line-clamp: 2;
    -webkit-box-orient: vertical;
    overflow: hidden;
  }
`;

/* The year range is a data readout: Fira Code (spec §3.2). Sixtyfour stays on the year buttons only */
const TimelineBadge = styled.div`
  background: rgba(20, 11, 23, 0.72);
  padding: 0.5rem 1rem;
  border-radius: var(--r-xs);
  font-size: 0.85rem;
  font-weight: 500;
  font-variant-numeric: tabular-nums;
  color: var(--ink);
  font-family: var(--font-mono);
  border: 1px solid var(--hairline-strong);
  white-space: nowrap;
  flex-shrink: 0;

  @media (max-width: 767px) {
    padding: 0.3rem 0.5rem;
    font-size: 0.6rem;
    border-radius: var(--r-xs);
  }
`;

// Persona-style Year Menu - vertical fan with subtle 3D rotation
function YearWheel3D({
  years,
  scrollProgress,
  isMobile = false,
  isPortrait = false,
  onScrollChange,
}: {
  years: number[];
  scrollProgress: number;
  isMobile?: boolean;
  isPortrait?: boolean;
  onScrollChange?: (progress: number) => void;
}) {
  // On portrait phones the wheel hugs the left edge: the visible width at the
  // wheel's depth is viewport.width, so pin it a small margin inside that
  // (the backing plate reaches ~0.4 left of the group, scaled by activeScale)
  const { viewport } = useThree();
  const basePosition: [number, number, number] = isPortrait
    ? [-viewport.width / 2 + 0.42, -2.0, 0] // Bottom-left edge on mobile portrait
    : isMobile
      ? [-2.5, -1.5, 0] // Left side on mobile landscape
      : [-3.5, -2.2, 0]; // Left side on desktop
  const fontSize = isPortrait ? 0.3 : isMobile ? 0.35 : 0.5;
  const activeScale = isPortrait ? 0.75 : isMobile ? 0.9 : 1;
  const groupRef = useRef<THREE.Group>(null);

  const currentIndex = Math.floor(scrollProgress * (years.length - 1));

  // Interactive scroll state
  const isDragging = useRef(false);
  const lastY = useRef(0);
  const velocity = useRef(0);
  const rubberBand = useRef(0);
  const lastTime = useRef(Date.now());

  // Momentum and rubber band animation
  useFrame(() => {
    if (!onScrollChange) return;

    const now = Date.now();
    const dt = Math.min((now - lastTime.current) / 1000, 0.1);
    lastTime.current = now;

    if (!isDragging.current && Math.abs(velocity.current) > 0.001) {
      // Apply momentum with friction
      const friction = 0.92;
      velocity.current *= friction;

      let newProgress = scrollProgress + velocity.current * dt * 60;

      // Rubber band effect at boundaries
      if (newProgress < 0) {
        rubberBand.current = newProgress;
        newProgress = 0;
        velocity.current *= 0.5; // Dampen at boundary
      } else if (newProgress > 1) {
        rubberBand.current = newProgress - 1;
        newProgress = 1;
        velocity.current *= 0.5;
      } else {
        // Spring back rubber band
        rubberBand.current *= 0.85;
      }

      onScrollChange(Math.max(0, Math.min(1, newProgress)));
    } else if (!isDragging.current) {
      // Spring back rubber band when not dragging
      rubberBand.current *= 0.85;
    }
  });

  const handlePointerDown = (e: ThreeEvent<PointerEvent>) => {
    if (!onScrollChange) return;
    isDragging.current = true;
    lastY.current = e.clientY;
    velocity.current = 0;
    e.stopPropagation();
    // Capture the pointer so the drag keeps tracking when it leaves the hit area.
    // R3F's event target is its own capture helper (not a DOM node), though it's
    // typed as the native EventTarget
    const target = e.target as unknown as Pick<Element, "setPointerCapture"> | null;
    target?.setPointerCapture(e.pointerId);
  };

  const handlePointerMove = (e: ThreeEvent<PointerEvent>) => {
    if (!isDragging.current || !onScrollChange) return;

    const clientY = e.clientY;
    const deltaY = lastY.current - clientY;
    lastY.current = clientY;

    const sensitivity = isMobile ? 0.004 : 0.002;
    velocity.current = deltaY * sensitivity;

    let newProgress = scrollProgress + velocity.current;

    // Rubber band resistance at boundaries
    if (newProgress < 0) {
      newProgress = newProgress * 0.3; // Resistance
      rubberBand.current = newProgress;
    } else if (newProgress > 1) {
      newProgress = 1 + (newProgress - 1) * 0.3;
      rubberBand.current = newProgress - 1;
    }

    onScrollChange(Math.max(-0.1, Math.min(1.1, newProgress)));
  };

  const handlePointerUp = () => {
    isDragging.current = false;
  };

  // Subtle 3D tilt based on scroll
  const tiltX = Math.sin(scrollProgress * Math.PI) * 0.1;
  const tiltY = Math.cos(scrollProgress * Math.PI * 0.5) * 0.05;

  useFrame((_, delta) => {
    if (groupRef.current) {
      // Very subtle breathing animation. Clamp the lerp factor — an unclamped
      // delta spike (tab switch, dropped frame) overshoots and flips the wheel
      const step = reducedMotion() ? 1 : Math.min(1, delta * 2);
      groupRef.current.rotation.y = THREE.MathUtils.lerp(
        groupRef.current.rotation.y,
        0.3 + tiltY,
        step,
      );
      groupRef.current.rotation.x = THREE.MathUtils.lerp(groupRef.current.rotation.x, tiltX, step);
    }
  });

  // Calculate which years to show (window around current)
  const visibleRange = 4;
  const scrollOffset = scrollProgress * (years.length - 1);

  return (
    <group ref={groupRef} position={basePosition} scale={activeScale}>
      {/* Interactive hit area for scroll */}
      <mesh
        position={[0.5, 0, 0.1]}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onPointerLeave={handlePointerUp}
      >
        <planeGeometry args={[2.5, 6]} />
        <meshBasicMaterial transparent opacity={0} />
      </mesh>

      {/* Vertical line accent */}
      <mesh position={[-0.4, 0, -0.5]}>
        <boxGeometry args={[0.02, 8, 0.02]} />
        <meshBasicMaterial color="#c9b1ff" transparent opacity={0.25} />
      </mesh>

      {/* Year items fanning out */}
      {years.map((year, i) => {
        // Position relative to current scroll
        const relativePos = i - scrollOffset;

        // Only show years within visible range
        if (Math.abs(relativePos) > visibleRange) return null;

        // Vertical position with curve
        const y = relativePos * (isMobile ? 0.6 : 0.8);

        // Z depth - items further from center recede
        const z = -Math.abs(relativePos) * 0.3;

        // X offset - fan out effect
        const x = Math.abs(relativePos) * 0.15;

        // Rotation - tilt away from center
        const rotZ = relativePos * 0.05;

        // Scale based on distance from center
        const distance = Math.abs(relativePos);
        const scale = Math.max(0.5, 1 - distance * 0.15);

        const isActive = i === currentIndex;

        return (
          <group
            key={year}
            position={[x, y, z]}
            rotation={[0, 0, rotZ]}
            scale={[scale, scale, scale]}
          >
            {/* Selection indicator */}
            {isActive && (
              <mesh position={[-0.3, 0, 0]}>
                <boxGeometry args={[0.08, isMobile ? 0.3 : 0.4, 0.02]} />
                <meshBasicMaterial color="#f5a3c7" />
              </mesh>
            )}

            {/* Year text */}
            <Text
              position={[0, 0, 0]}
              fontSize={isActive ? fontSize : fontSize * 0.7}
              color={isActive ? "#fbf3f6" : "#9a7f98"}
              anchorX="left"
              anchorY="middle"
              font="/fonts/Sixtyfour.woff"
            >
              {year}
            </Text>

            {/* Subtle glow behind active year */}
            {isActive && (
              <mesh position={[0.5, 0, -0.1]}>
                <planeGeometry args={[isMobile ? 1.1 : 1.5, isMobile ? 0.45 : 0.6]} />
                <meshBasicMaterial color="#c9b1ff" transparent opacity={0.1} />
              </mesh>
            )}
          </group>
        );
      })}

      {/* Decorative bracket */}
      <mesh position={[-0.5, 0, -0.3]}>
        <boxGeometry args={[0.03, 3, 0.03]} />
        <meshStandardMaterial color="#3a2040" metalness={0.8} roughness={0.3} />
      </mesh>
    </group>
  );
}

// Smooth step for nicer fade transitions
function smoothstep(t: number): number {
  return t * t * (3 - 2 * t);
}

function TimelineContent({
  projects,
  timelineYears,
  scrollProgress,
  onProjectClick,
  onScrollChange,
  isMobile = false,
  isLandscape = false,
}: TimelineSceneProps) {
  const currentRealYear = new Date().getFullYear();
  // Gap between concurrently-active cards in the stack
  const cardSpacing = isMobile ? (isLandscape ? 1.4 : 1.2) : 2.0;
  // How fast cards slide in/out per year outside their active span
  const slideSpacing = isMobile ? 2.0 : 2.8;
  // How many year-units past its span a card stays (fading) before culling
  const fadeRange = 1.0;

  const lastIdx = Math.max(0, timelineYears.length - 1);
  const lastYear = timelineYears[lastIdx];
  const yearFloat = scrollProgress * Math.max(1, lastIdx);
  const floorIdx = Math.min(Math.floor(yearFloat), lastIdx);
  const ceilIdx = Math.min(floorIdx + 1, lastIdx);
  const t = yearFloat - floorIdx;

  const activeCache = new Map<number, Project[]>();
  const getActiveForYear = (year: number) => {
    let list = activeCache.get(year);
    if (!list) {
      list = projects.filter((p) => {
        const tl = p.timeline as ProjectTimeline;
        return tl.startYear <= year && (tl.endYear ?? currentRealYear) >= year;
      });
      activeCache.set(year, list);
    }
    return list;
  };

  const getYInStack = (slug: string, stack: Project[]) => {
    const idx = stack.findIndex((p) => p.slug === slug);
    if (idx === -1) return 0;
    return (idx - (stack.length - 1) / 2) * cardSpacing;
  };

  // A card is pinned in view for its ENTIRE active span (start → end year).
  // Outside the span it slides in from below / out above while fading, so
  // trackpad scrolling moves everything continuously — no fade-in-place pops.
  const visibleProjects = projects.flatMap((project, order) => {
    const tl = project.timeline as ProjectTimeline;
    const startIdx = timelineYears.indexOf(tl.startYear);
    // (lastYear only misses when there are no years, so startIdx is -1 too)
    if (startIdx === -1 || lastYear === undefined) return [];
    const endIdxRaw = timelineYears.indexOf(Math.min(tl.endYear ?? currentRealYear, lastYear));
    const endIdx = endIdxRaw === -1 ? lastIdx : endIdxRaw;

    // How far the scroll position sits outside the project's active span
    // (0 while active; >0 upcoming; <0 already passed)
    const slide = Math.max(startIdx, Math.min(endIdx, yearFloat)) - yearFloat;
    const dist = Math.abs(slide);
    if (dist >= fadeRange) return [];

    // Stack position among concurrently-active projects, interpolated between
    // the adjacent years (clamped to this project's span) for continuous motion
    // Both indices are clamped into the span, so these are always in range
    const floorYear = timelineYears[Math.max(startIdx, Math.min(endIdx, floorIdx))];
    const ceilYear = timelineYears[Math.max(startIdx, Math.min(endIdx, ceilIdx))];
    if (floorYear === undefined || ceilYear === undefined) return [];
    const yFloor = getYInStack(project.slug, getActiveForYear(floorYear));
    const yCeil = getYInStack(project.slug, getActiveForYear(ceilYear));
    const stackY = yFloor + (yCeil - yFloor) * t;

    return [
      {
        project,
        y: stackY - slide * slideSpacing,
        opacity: 1 - smoothstep(dist / fadeRange),
        isActive: dist < 0.15,
        order,
      },
    ];
  });

  return (
    <>
      {/* Lighting - subtle, with a rose key and a lilac fill */}
      <ambientLight intensity={0.5} />
      <pointLight position={[10, 10, 10]} intensity={0.8} color="#ffffff" />
      <pointLight position={[-5, 5, 5]} intensity={0.2} color="#f5a3c7" />
      <spotLight position={[0, 8, 8]} angle={0.4} penumbra={1} intensity={0.3} color="#c9b1ff" />

      {/* Persona-style Year wheel */}
      <YearWheel3D
        years={timelineYears}
        scrollProgress={scrollProgress}
        isMobile={isMobile}
        isPortrait={isMobile && !isLandscape}
        onScrollChange={onScrollChange}
      />

      {/* Project cards - adjust position based on viewport */}
      <group
        position={[isMobile ? (isLandscape ? 0.5 : 0) : 1, isMobile && !isLandscape ? 0.3 : 0, 0]}
      >
        {visibleProjects.map(({ project, y, opacity, isActive, order }) => (
          <HtmlProjectCard
            key={project.slug}
            isMobile={isMobile}
            isLandscape={isLandscape}
            project={project}
            position={[0, y, 0]}
            isActive={isActive}
            index={order}
            onClick={() => onProjectClick(project)}
            animationProgress={opacity}
          />
        ))}
      </group>

      {/* Grid floor - very subtle */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -5, 0]}>
        <planeGeometry args={[40, 40, 40, 40]} />
        <meshBasicMaterial color="#3a1f40" wireframe transparent opacity={0.05} />
      </mesh>
    </>
  );
}

export function TimelineScene({
  projects,
  timelineYears,
  scrollProgress,
  onProjectClick,
  onScrollChange,
  isMobile = false,
  isLandscape = false,
}: TimelineSceneProps) {
  // Responsive camera settings
  const cameraZ = isMobile ? (isLandscape ? 7 : 6) : 8;
  const cameraY = isMobile && !isLandscape ? 0.5 : 0;
  const fov = isMobile ? (isLandscape ? 55 : 60) : 50;

  return (
    <Canvas
      gl={{ antialias: true, alpha: true, powerPreference: "high-performance" }}
      dpr={[1, 2]}
      style={{
        position: "fixed",
        top: 0,
        left: 0,
        width: "100%",
        height: "100%",
        // The page paints its own still lava behind the scene (app/work/WorkPage.tsx)
        background: "transparent",
      }}
    >
      <PerspectiveCamera makeDefault position={[0, cameraY, cameraZ]} fov={fov} />
      <fog attach="fog" args={["#140b17", 12, 28]} />

      <Suspense fallback={null}>
        <TimelineContent
          projects={projects}
          timelineYears={timelineYears}
          scrollProgress={scrollProgress}
          onProjectClick={onProjectClick}
          onScrollChange={onScrollChange}
          isMobile={isMobile}
          isLandscape={isLandscape}
        />
      </Suspense>
    </Canvas>
  );
}
