'use client';

import * as React from 'react';
import { useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export interface ShowcaseSection {
  id: string;
  labelTop: string;
  labelBottom: string;
  description: string;
  backgroundImage: string;
  thumbnailImage: string;
  objectPosition?: string;
}

export interface EditorialColumnShowcaseProps
  extends Omit<React.HTMLAttributes<HTMLElement>, 'onChange'> {
  brandName?: string;
  brandLogo?: React.ReactNode;
  taglineTop?: string;
  taglineBottom?: string;
  headlineTop?: string;
  headlineBottom?: string;
  ctaLabel?: string;
  scrollHintLabel?: string;
  sections?: ShowcaseSection[];
  activeId?: string | null;
  defaultActiveId?: string | null;
  onActiveChange?: (id: string | null) => void;
  onCtaClick?: (activeSection: ShowcaseSection | null) => void;
  showCustomCursor?: boolean;
  theme?: 'auto' | 'light' | 'dark';
}

export const DEFAULT_SHOWCASE_SECTIONS: ShowcaseSection[] = [
  {
    id: 'approach',
    labelTop: 'OUR',
    labelBottom: 'APPROACH',
    description:
      'Driven by a quiet dedication to refining how people experience seating, our studio approach balances sculptural geometry, tactile materiality, and ergonomic poise.',
    backgroundImage:
      'https://cdn.21st.dev/assets/mirror/59/5992522a468bf3b82319f7fb4d691568a55f6febeb3730c158597f18c6d03587.jpg',
    thumbnailImage:
      'https://cdn.21st.dev/assets/mirror/83/836372d0883f6df4c0b8fedba7f959167c22fe08be74fa731d8e62d493765dba.jpg',
    objectPosition: 'center center',
  },
  {
    id: 'technology',
    labelTop: 'OUR',
    labelBottom: 'TECHNOLOGY',
    description:
      'Guided by the belief that precision engineering elevates everyday comfort, we continually develop bentwood and composite joinery for timeless silhouettes.',
    backgroundImage:
      'https://cdn.21st.dev/assets/mirror/8c/8c3ccac0a744435c2c81d98309f25e7309c19f1ea03604b4aefc13255e587643.jpg',
    thumbnailImage:
      'https://cdn.21st.dev/assets/mirror/16/161e348dcc16aa9080720ac4f7cc72484e89c6dc3d4143320418b6d3d984583a.jpg',
    objectPosition: 'center 55%',
  },
  {
    id: 'story',
    labelTop: 'OUR',
    labelBottom: 'STORY',
    description:
      'Founded by a collective of industrial designers, craftspeople, and architects united by a single ambition: turning functional seating into calm sculptural objects.',
    backgroundImage:
      'https://cdn.21st.dev/assets/mirror/f9/f9a12b11c425a05d1f47747926aa033d1e699f1015237bd431dd1f5d267e6878.jpg',
    thumbnailImage:
      'https://cdn.21st.dev/assets/mirror/9d/9d6371ed350c58e807169055f8b42cf666d299768ed8c8ad8594605d63b33222.jpg',
    objectPosition: 'center center',
  },
  {
    id: 'design-team',
    labelTop: 'OUR',
    labelBottom: 'DESIGN TEAM',
    description:
      'Brought together by a shared respect for proportion and craft, our studio team shapes every detail from initial hand sketches to finished gallery pieces.',
    backgroundImage:
      'https://cdn.21st.dev/assets/mirror/16/1621d1ce310feffcec118a94e4047029aed3d9769d49d6910da372e8ccc210b1.jpg',
    thumbnailImage:
      'https://cdn.21st.dev/assets/mirror/46/46da3fc2173e200731c80449102f57e81bf2c59adc7317042cdf50f2eb0f5666.jpg',
    objectPosition: 'center 45%',
  },
];

function FormeraLogoMark({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 28 24"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <path
        fillRule="evenodd"
        clipRule="evenodd"
        d="M8.5 1.5C11.15 1.5 13.4 3.05 14 5.25C14.6 3.05 16.85 1.5 19.5 1.5C23.09 1.5 26 4.41 26 8C26 11.15 23.75 13.78 20.76 14.37C20.92 14.88 21 15.43 21 16C21 19.59 17.87 22.5 14 22.5C10.13 22.5 7 19.59 7 16C7 15.43 7.08 14.88 7.24 14.37C4.25 13.78 2 11.15 2 8C2 4.41 4.91 1.5 8.5 1.5ZM14 14.4C15.93 14.4 17.5 12.83 17.5 10.9C17.5 8.97 15.93 7.4 14 7.4C12.07 7.4 10.5 8.97 10.5 10.9C10.5 12.83 12.07 14.4 14 14.4Z"
        fill="currentColor"
      />
    </svg>
  );
}

function DiagonalArrowIcon({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 16 16"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <path
        d="M3.5 3.5L12.5 12.5M12.5 12.5V5.2M12.5 12.5H5.2"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="square"
        strokeLinejoin="miter"
      />
    </svg>
  );
}

function AsteriskCursorSvg({
  className,
  style,
}: {
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <svg
      viewBox="0 0 28 28"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      style={style}
      aria-hidden="true"
    >
      <g fill="currentColor">
        <rect x="12.1" y="2.5" width="3.8" height="23" rx="0.4" />
        <rect
          x="12.1"
          y="2.5"
          width="3.8"
          height="23"
          rx="0.4"
          transform="rotate(60 14 14)"
        />
        <rect
          x="12.1"
          y="2.5"
          width="3.8"
          height="23"
          rx="0.4"
          transform="rotate(120 14 14)"
        />
      </g>
    </svg>
  );
}

export const EditorialColumnShowcase = React.forwardRef<
  HTMLElement,
  EditorialColumnShowcaseProps
>(function EditorialColumnShowcase(
  {
    brandName = 'Formera',
    brandLogo,
    taglineTop = 'Where Form',
    taglineBottom = 'Meets Quiet Craft',
    headlineTop = 'SCULPTING COMFORT',
    headlineBottom = 'WITH EVERY CURVE',
    ctaLabel = 'EXPLORE COLLECTION',
    scrollHintLabel = 'Scroll down to explore',
    sections = DEFAULT_SHOWCASE_SECTIONS,
    activeId: controlledActiveId,
    defaultActiveId = null,
    onActiveChange,
    onCtaClick,
    showCustomCursor = true,
    theme = 'auto',
    className,
    ...rest
  },
  forwardedRef
) {
  const prefersReducedMotion = useReducedMotion();
  const rawId = React.useId();
  const scopeId = React.useMemo(() => rawId.replace(/:/g, ''), [rawId]);

  const [mounted, setMounted] = React.useState(false);
  const [uncontrolledActiveId, setUncontrolledActiveId] = React.useState<string | null>(
    defaultActiveId
  );
  const [hoveredId, setHoveredId] = React.useState<string | null>(null);
  const [leavingId, setLeavingId] = React.useState<string | null>(null);
  const [cursorPos, setCursorPos] = React.useState({ x: -100, y: -100, visible: false });
  const [cursorPressed, setCursorPressed] = React.useState(false);

  const stageRef = React.useRef<HTMLElement | null>(null);
  const leaveTimerRef = React.useRef<number | null>(null);

  const setMergedRef = React.useCallback(
    (node: HTMLElement | null) => {
      stageRef.current = node;
      if (typeof forwardedRef === 'function') {
        forwardedRef(node);
      } else if (forwardedRef) {
        forwardedRef.current = node;
      }
    },
    [forwardedRef]
  );

  const activeId =
    controlledActiveId !== undefined ? controlledActiveId : uncontrolledActiveId;

  const updateActiveId = React.useCallback(
    (nextId: string | null) => {
      if (controlledActiveId === undefined) {
        setUncontrolledActiveId(nextId);
      }
      onActiveChange?.(nextId);
    },
    [controlledActiveId, onActiveChange]
  );

  React.useEffect(() => {
    const raf = requestAnimationFrame(() => setMounted(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  React.useEffect(() => {
    return () => {
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
    };
  }, []);

  const safeSections = sections.length > 0 ? sections : DEFAULT_SHOWCASE_SECTIONS;
  const colCount = safeSections.length;
  const activeIndex = safeSections.findIndex((s) => s.id === activeId);
  const activeSection: ShowcaseSection | null =
    activeIndex >= 0 ? (safeSections[activeIndex] ?? null) : null;
  const isExpanded = activeSection !== null;

  const getNextSectionId = React.useCallback(
    (currentIdx: number): string | null =>
      safeSections[(currentIdx + 1) % colCount]?.id ?? null,
    [safeSections, colCount]
  );

  const handleColumnEnter = React.useCallback(
    (id: string) => {
      if (isExpanded) return;
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
      if (hoveredId && hoveredId !== id) {
        setLeavingId(hoveredId);
        leaveTimerRef.current = window.setTimeout(() => {
          setLeavingId(null);
        }, 620);
      }
      setHoveredId(id);
    },
    [isExpanded, hoveredId]
  );

  const handleGridLeave = React.useCallback(() => {
    if (isExpanded) return;
    if (hoveredId) {
      setLeavingId(hoveredId);
      if (leaveTimerRef.current !== null) {
        window.clearTimeout(leaveTimerRef.current);
      }
      leaveTimerRef.current = window.setTimeout(() => {
        setLeavingId(null);
      }, 620);
    }
    setHoveredId(null);
  }, [isExpanded, hoveredId]);

  const handleSelectSection = React.useCallback(
    (id: string) => {
      updateActiveId(id);
      setHoveredId(id);
      setLeavingId(null);
    },
    [updateActiveId]
  );

  const handleCollapse = React.useCallback(() => {
    updateActiveId(null);
  }, [updateActiveId]);

  const handleExploreClick = React.useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (onCtaClick) {
        onCtaClick(activeSection);
        return;
      }
      if (!activeSection) {
        const firstSection = safeSections[0];
        if (firstSection) handleSelectSection(firstSection.id);
      } else {
        const nextId = getNextSectionId(activeIndex);
        if (nextId) handleSelectSection(nextId);
      }
    },
    [onCtaClick, activeSection, activeIndex, safeSections, handleSelectSection, getNextSectionId]
  );

  const handleNextStory = React.useCallback(
    (e: React.MouseEvent) => {
      e.stopPropagation();
      if (activeIndex >= 0) {
        const nextId = getNextSectionId(activeIndex);
        if (nextId) handleSelectSection(nextId);
      }
    },
    [activeIndex, handleSelectSection, getNextSectionId]
  );

  React.useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!isExpanded) return;
      if (e.key === 'Escape') {
        updateActiveId(null);
      } else if (e.key === 'ArrowRight') {
        const nextId = getNextSectionId(activeIndex);
        if (nextId) handleSelectSection(nextId);
      } else if (e.key === 'ArrowLeft') {
        const prevIdx = (activeIndex + colCount - 1) % colCount;
        const prevSection = safeSections[prevIdx];
        if (prevSection) handleSelectSection(prevSection.id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    isExpanded,
    activeIndex,
    colCount,
    safeSections,
    updateActiveId,
    handleSelectSection,
    getNextSectionId,
  ]);

  const handlePointerMove = React.useCallback(
    (e: React.PointerEvent<HTMLElement>) => {
      if (!showCustomCursor || e.pointerType !== 'mouse' || !stageRef.current) return;
      const rect = stageRef.current.getBoundingClientRect();
      setCursorPos({
        x: e.clientX - rect.left,
        y: e.clientY - rect.top,
        visible: true,
      });
    },
    [showCustomCursor]
  );

  const handlePointerLeave = React.useCallback(() => {
    setCursorPos((prev) => ({ ...prev, visible: false }));
    setCursorPressed(false);
    handleGridLeave();
  }, [handleGridLeave]);

  const getClipPath = (idx: number, id: string): string => {
    const colWidth = 100 / colCount;
    const leftPct = idx * colWidth;
    const rightPct = (colCount - 1 - idx) * colWidth;

    if (activeId === id) {
      return 'inset(0% 0% 0% 0%)';
    }
    if (activeId && activeId !== id) {
      return `inset(100% ${rightPct}% 0% ${leftPct}%)`;
    }
    if (hoveredId === id) {
      return `inset(0% ${rightPct}% 0% ${leftPct}%)`;
    }
    if (leavingId === id) {
      return `inset(0% ${rightPct}% 100% ${leftPct}%)`;
    }
    return `inset(100% ${rightPct}% 0% ${leftPct}%)`;
  };

  const themeSurfaceClasses =
    theme === 'dark'
      ? 'bg-zinc-950 text-zinc-50'
      : theme === 'light'
      ? 'bg-white text-zinc-950'
      : 'bg-white text-zinc-950 dark:bg-zinc-950 dark:text-zinc-50';

  const dividerClasses =
    theme === 'dark'
      ? 'bg-zinc-800'
      : theme === 'light'
      ? 'bg-zinc-200'
      : 'bg-zinc-200 dark:bg-zinc-800';

  const pillIdleClasses =
    theme === 'dark'
      ? 'border-zinc-300 text-zinc-50 hover:bg-zinc-50 hover:border-zinc-50 hover:text-zinc-950'
      : theme === 'light'
      ? 'border-zinc-800 text-zinc-950 hover:bg-zinc-950 hover:border-zinc-950 hover:text-white'
      : 'border-zinc-800 text-zinc-950 hover:bg-zinc-950 hover:border-zinc-950 hover:text-white dark:border-zinc-300 dark:text-zinc-50 dark:hover:bg-zinc-50 dark:hover:border-zinc-50 dark:hover:text-zinc-950';

  const titleIdleClasses =
    theme === 'dark'
      ? 'text-zinc-100'
      : theme === 'light'
      ? 'text-zinc-950'
      : 'text-zinc-950 dark:text-zinc-100';

  const cursorColorClasses =
    theme === 'dark'
      ? 'text-zinc-100'
      : theme === 'light'
      ? 'text-zinc-950'
      : 'text-zinc-950 dark:text-zinc-100';

  const dur = prefersReducedMotion ? '0.01ms' : undefined;

  return (
    <section
      ref={setMergedRef}
      data-scope={scopeId}
      className={cn(
        'relative min-h-[340px] w-full aspect-[648/407] overflow-hidden select-none sm:min-h-0',
        themeSurfaceClasses,
        showCustomCursor && 'md:cursor-none',
        className
      )}
      style={{
        containerType: 'inline-size',
        fontFamily:
          "'Jost', 'Plus Jakarta Sans', 'Futura', 'Century Gothic', -apple-system, sans-serif",
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      onPointerDown={() => setCursorPressed(true)}
      onPointerUp={() => setCursorPressed(false)}
      aria-label={`${brandName} interactive architectural showcase`}
      {...rest}
    >
      {/* Full-bleed Clipped Photo Layers */}
      {safeSections.map((section, idx) => {
        const isActive = activeId === section.id;
        const isHovered = !isExpanded && hoveredId === section.id;
        return (
          <div
            key={section.id}
            aria-hidden="true"
            className={cn(
              'pointer-events-none absolute inset-0 overflow-hidden will-change-[clip-path]',
              isActive ? 'z-[3]' : isHovered ? 'z-[2]' : 'z-[1]'
            )}
            style={{
              clipPath: getClipPath(idx, section.id),
              transition: `clip-path ${dur ?? '720ms'} cubic-bezier(0.76, 0, 0.24, 1)`,
            }}
          >
            <img
              src={section.backgroundImage}
              alt=""
              className="block h-full w-full object-cover"
              style={{
                objectPosition: section.objectPosition ?? 'center center',
                transform: isActive ? 'scale(1)' : 'scale(1.03)',
                transition: `transform ${dur ?? '900ms'} cubic-bezier(0.22, 1, 0.36, 1)`,
              }}
            />
          </div>
        );
      })}

      {/* Editorial Legibility Scrim */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[4]"
        style={{
          background:
            'linear-gradient(180deg, rgba(16,16,14,0.34) 0%, rgba(16,16,14,0.12) 45%, rgba(16,16,14,0.56) 100%)',
          opacity: isExpanded ? 1 : 0,
          transition: `opacity ${dur ?? '550ms'} ease`,
        }}
      />

      {/* Vertical Grid Dividers */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-[5]"
        style={{
          opacity: isExpanded ? 0 : 1,
          transition: `opacity ${dur ?? '420ms'} ease`,
        }}
      >
        {safeSections.slice(1).map((section, i) => (
          <div
            key={section.id}
            className={cn('absolute top-0 bottom-0 w-px', dividerClasses)}
            style={{ left: `${((i + 1) * 100) / colCount}%` }}
          />
        ))}
      </div>

      {/* 4 Interactive Column Hit Areas */}
      {!isExpanded && (
        <div
          className="absolute inset-0 z-[10] grid"
          style={{ gridTemplateColumns: `repeat(${colCount}, minmax(0, 1fr))` }}
          role="list"
        >
          {safeSections.map((section) => (
            <button
              key={section.id}
              type="button"
              onMouseEnter={() => handleColumnEnter(section.id)}
              onFocus={() => handleColumnEnter(section.id)}
              onClick={() => handleSelectSection(section.id)}
              aria-label={`${section.labelTop} ${section.labelBottom}`}
              className="relative h-full w-full cursor-inherit border-0 bg-transparent text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-zinc-900 dark:focus-visible:ring-zinc-100"
            />
          ))}
        </div>
      )}

      {/* Expanded Backdrop Click-to-Collapse */}
      {isExpanded && (
        <button
          type="button"
          onClick={handleCollapse}
          aria-label="Return to column overview"
          className="absolute inset-0 z-[18] cursor-inherit border-0 bg-transparent p-0"
        />
      )}

      {/* Top Chrome Overlay */}
      <header
        className={cn(
          'pointer-events-none absolute inset-0 z-[20] transition-colors duration-500',
          isExpanded && 'text-white'
        )}
      >
        {/* Brand Lockup */}
        <button
          type="button"
          onClick={handleCollapse}
          aria-label={`${brandName} overview`}
          className="pointer-events-auto absolute inline-flex cursor-inherit items-center border-0 bg-transparent p-0 text-current"
          style={{
            left: '2.78%',
            top: '4.18%',
            gap: '0.72cqw',
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'translateY(0)' : 'translateY(6px)',
            transition: `opacity ${dur ?? '600ms'} ease 80ms, transform ${
              dur ?? '600ms'
            } cubic-bezier(0.22, 1, 0.36, 1) 80ms`,
          }}
        >
          {brandLogo ?? (
            <FormeraLogoMark
              className="shrink-0"
              style={{ width: '2.15cqw', height: '1.85cqw' }}
            />
          )}
          <span
            style={{
              fontSize: 'clamp(12px, 1.46cqw, 20px)',
              fontWeight: 500,
              letterSpacing: '-0.005em',
              lineHeight: 1,
            }}
          >
            {brandName}
          </span>
        </button>

        {/* Tagline (Col 2) */}
        <p
          className="absolute m-0 hidden sm:block"
          style={{
            left: '27.01%',
            top: '4.18%',
            fontSize: 'clamp(11px, 1.32cqw, 18px)',
            fontWeight: 400,
            lineHeight: 1.28,
            letterSpacing: '-0.005em',
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'translateY(0)' : 'translateY(6px)',
            transition: `opacity ${dur ?? '600ms'} ease 140ms, transform ${
              dur ?? '600ms'
            } cubic-bezier(0.22, 1, 0.36, 1) 140ms`,
          }}
        >
          {taglineTop}
          <br />
          {taglineBottom}
        </p>

        {/* Hero Headline (Col 3-4) */}
        <div
          className="absolute"
          style={{ left: '52.78%', top: '5.41%', width: '44%' }}
        >
          <h2
            className="m-0 uppercase"
            style={{
              fontSize: 'clamp(16px, 3.92cqw, 52px)',
              fontWeight: 400,
              lineHeight: 1.15,
              letterSpacing: '0.015em',
            }}
          >
            <span className="block overflow-hidden">
              <span
                className="block"
                style={{
                  opacity: mounted ? 1 : 0,
                  transform: mounted ? 'translateY(0)' : 'translateY(24%)',
                  transition: `opacity ${dur ?? '700ms'} ease 120ms, transform ${
                    dur ?? '750ms'
                  } cubic-bezier(0.22, 1, 0.36, 1) 120ms`,
                }}
              >
                {headlineTop}
              </span>
            </span>
            <span className="block overflow-hidden">
              <span
                className="block"
                style={{
                  opacity: mounted ? 1 : 0,
                  transform: mounted ? 'translateY(0)' : 'translateY(24%)',
                  transition: `opacity ${dur ?? '700ms'} ease 240ms, transform ${
                    dur ?? '750ms'
                  } cubic-bezier(0.22, 1, 0.36, 1) 240ms`,
                }}
              >
                {headlineBottom}
              </span>
            </span>
          </h2>
        </div>

        {/* Pill CTA Button */}
        <button
          type="button"
          onClick={handleExploreClick}
          className={cn(
            'pointer-events-auto absolute top-[35%] sm:top-[23.59%] inline-flex cursor-inherit items-center justify-center whitespace-nowrap rounded-full border uppercase transition-colors duration-300',
            isExpanded
              ? 'border-white bg-white text-zinc-950 hover:border-zinc-200 hover:bg-zinc-200'
              : cn('bg-transparent', pillIdleClasses)
          )}
          style={{
            left: '52.62%',
            height: 'clamp(26px, 2.95cqw, 42px)',
            minWidth: 'clamp(110px, 14.55cqw, 210px)',
            padding: '0 clamp(10px, 1.45cqw, 22px)',
            fontSize: 'clamp(9px, 0.98cqw, 14px)',
            fontWeight: 400,
            letterSpacing: '0.035em',
            opacity: mounted ? 1 : 0,
            transform: mounted ? 'scaleX(1)' : 'scaleX(0.45)',
            transformOrigin: 'left center',
            transition: `background-color 350ms ease, border-color 350ms ease, color 350ms ease, opacity ${
              dur ?? '550ms'
            } ease 320ms, transform ${dur ?? '650ms'} cubic-bezier(0.22, 1, 0.36, 1) 320ms`,
          }}
        >
          {ctaLabel}
        </button>
      </header>

      {/* Idle 4-Column Bottom Titles */}
      <div
        className="pointer-events-none absolute inset-0 z-[15]"
        aria-hidden={isExpanded}
      >
        {safeSections.map((section, idx) => (
          <div
            key={section.id}
            className={cn('absolute uppercase', titleIdleClasses)}
            style={{
              left: `${(idx * 100) / colCount + 2.78}%`,
              bottom: '6.14%',
              fontSize: 'clamp(11px, 2.68cqw, 36px)',
              fontWeight: 400,
              lineHeight: 1.18,
              letterSpacing: '0.012em',
              opacity: mounted && !isExpanded ? 1 : 0,
              transform: mounted && !isExpanded ? 'translateY(0)' : 'translateY(14px)',
              transition: `opacity ${dur ?? '500ms'} ease ${
                isExpanded ? 0 : 180 + idx * 70
              }ms, transform ${dur ?? '620ms'} cubic-bezier(0.22, 1, 0.36, 1) ${
                isExpanded ? 0 : 180 + idx * 70
              }ms`,
            }}
          >
            <div>{section.labelTop}</div>
            <div>{section.labelBottom}</div>
          </div>
        ))}
      </div>

      {/* Expanded Active Title (Bottom-Left) */}
      <div
        aria-live="polite"
        className="pointer-events-none absolute z-[22] uppercase text-white"
        style={{
          left: '2.78%',
          bottom: '6.14%',
          fontSize: 'clamp(16px, 3.02cqw, 40px)',
          fontWeight: 400,
          lineHeight: 1.15,
          letterSpacing: '0.012em',
          opacity: isExpanded ? 1 : 0,
          transform: isExpanded ? 'translateY(0)' : 'translateY(16px)',
          transition: `opacity ${dur ?? '550ms'} ease 160ms, transform ${
            dur ?? '650ms'
          } cubic-bezier(0.22, 1, 0.36, 1) 160ms`,
        }}
      >
        {activeSection && (
          <>
            <div>{activeSection.labelTop}</div>
            <div>{activeSection.labelBottom}</div>
          </>
        )}
      </div>

      {/* Expanded Narrative Description (Col 3 Bottom) */}
      <p
        className="pointer-events-none absolute z-[22] m-0 hidden text-white/95 sm:block"
        style={{
          left: '52.1%',
          bottom: '6.4%',
          width: '24.5%',
          fontSize: 'clamp(11px, 1.24cqw, 16px)',
          fontWeight: 300,
          lineHeight: 1.45,
          letterSpacing: '0.005em',
          opacity: isExpanded ? 1 : 0,
          transform: isExpanded ? 'translateY(0)' : 'translateY(14px)',
          transition: `opacity ${dur ?? '550ms'} ease 220ms, transform ${
            dur ?? '650ms'
          } cubic-bezier(0.22, 1, 0.36, 1) 220ms`,
        }}
      >
        {activeSection ? activeSection.description : ''}
      </p>

      {/* Expanded Circular Preview Bubble */}
      <button
        type="button"
        onClick={handleNextStory}
        tabIndex={isExpanded ? 0 : -1}
        aria-label={(() => {
          const nextSection = activeSection
            ? safeSections[(activeIndex + 1) % colCount]
            : undefined;
          return nextSection
            ? `Next story: ${nextSection.labelTop} ${nextSection.labelBottom}`
            : 'Next story';
        })()}
        className={cn(
          'group absolute z-[25] cursor-inherit rounded-full border-0 bg-transparent p-0',
          isExpanded ? 'pointer-events-auto' : 'pointer-events-none'
        )}
        style={{
          left: '69.5%',
          top: '39.2%',
          width: '17.8cqw',
          height: '17.8cqw',
          opacity: isExpanded ? 1 : 0,
          transform: isExpanded ? 'scale(1)' : 'scale(0.76)',
          transition: `opacity ${dur ?? '520ms'} ease 180ms, transform ${
            dur ?? '680ms'
          } cubic-bezier(0.22, 1, 0.36, 1) 180ms`,
        }}
      >
        <div className="h-full w-full overflow-hidden rounded-full bg-zinc-100 shadow-[0_12px_32px_rgba(0,0,0,0.22)]">
          {activeSection && (
            <img
              src={activeSection.thumbnailImage}
              alt={`${activeSection.labelTop} ${activeSection.labelBottom} detail preview`}
              className="block h-full w-full object-cover transition-transform duration-500 ease-out group-hover:scale-105"
            />
          )}
        </div>
        <span
          aria-hidden="true"
          className="absolute right-[1%] bottom-[2%] flex items-center justify-center rounded-full bg-white text-zinc-950 shadow-md transition-transform duration-300 ease-out group-hover:translate-x-0.5 group-hover:translate-y-0.5 group-hover:scale-105"
          style={{ width: '4.35cqw', height: '4.35cqw' }}
        >
          <DiagonalArrowIcon style={{ width: '1.55cqw', height: '1.55cqw' }} />
        </span>
      </button>

      {/* Expanded Scroll Hint CTA (Bottom-Right) */}
      <button
        type="button"
        onClick={handleNextStory}
        tabIndex={isExpanded ? 0 : -1}
        className={cn(
          'group absolute z-[25] inline-flex cursor-inherit items-center border-0 bg-transparent p-0 text-white/95',
          isExpanded ? 'pointer-events-auto' : 'pointer-events-none'
        )}
        style={{
          right: '2.78%',
          bottom: '6.4%',
          gap: '0.45cqw',
          fontSize: 'clamp(11px, 1.24cqw, 16px)',
          fontWeight: 400,
          letterSpacing: '0.005em',
          opacity: isExpanded ? 1 : 0,
          transform: isExpanded ? 'translateY(0)' : 'translateY(10px)',
          transition: `opacity ${dur ?? '500ms'} ease 260ms, transform ${
            dur ?? '600ms'
          } cubic-bezier(0.22, 1, 0.36, 1) 260ms`,
        }}
      >
        <span>{scrollHintLabel}</span>
        <DiagonalArrowIcon
          className="transition-transform duration-300 group-hover:translate-x-0.5 group-hover:translate-y-0.5"
          style={{ width: '1.05cqw', height: '1.05cqw' }}
        />
      </button>

      {/* Custom Geometric Asterisk Cursor */}
      {showCustomCursor && (
        <div
          aria-hidden="true"
          className={cn(
            'pointer-events-none absolute top-0 left-0 z-[50] hidden will-change-transform md:block',
            isExpanded ? 'text-zinc-950' : cursorColorClasses
          )}
          style={{
            width: '2.95cqw',
            height: '2.95cqw',
            opacity: cursorPos.visible ? 1 : 0,
            transform: `translate3d(${cursorPos.x}px, ${cursorPos.y}px, 0) translate(-50%, -50%)`,
            transition: 'opacity 180ms ease',
          }}
        >
          <div
            className="h-full w-full"
            style={{
              transform: cursorPressed
                ? 'scale(0.84) rotate(60deg)'
                : hoveredId || isExpanded
                ? 'scale(1.04) rotate(30deg)'
                : 'scale(1) rotate(0deg)',
              transition: `transform ${dur ?? '280ms'} cubic-bezier(0.22, 1, 0.36, 1)`,
            }}
          >
            <AsteriskCursorSvg className="h-full w-full" />
          </div>
        </div>
      )}
    </section>
  );
});

export const component = EditorialColumnShowcase;
export const Component = EditorialColumnShowcase;
export default EditorialColumnShowcase;
