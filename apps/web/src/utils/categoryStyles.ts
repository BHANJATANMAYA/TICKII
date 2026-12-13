export interface CategoryTheme {
  badge: string;
  accentBar: string;
  heroGlow: string;
}

const CATEGORY_THEMES: Record<string, CategoryTheme> = {
  music: {
    badge: 'bg-zinc-950 text-white',
    accentBar: 'bg-zinc-950',
    heroGlow: 'from-zinc-950 via-zinc-900 to-stone-900',
  },
  conference: {
    badge: 'bg-zinc-100 text-zinc-900 ring-1 ring-inset ring-zinc-300',
    accentBar: 'bg-zinc-800',
    heroGlow: 'from-zinc-950 via-zinc-900 to-zinc-800',
  },
  workshop: {
    badge: 'bg-stone-100 text-stone-900 ring-1 ring-inset ring-stone-300',
    accentBar: 'bg-stone-700',
    heroGlow: 'from-stone-950 via-zinc-900 to-stone-800',
  },
  theater: {
    badge: 'bg-zinc-900 text-zinc-50',
    accentBar: 'bg-zinc-900',
    heroGlow: 'from-zinc-950 via-stone-950 to-zinc-900',
  },
};

const DEFAULT_THEME: CategoryTheme = {
  badge: 'bg-zinc-100 text-zinc-800 ring-1 ring-inset ring-zinc-200',
  accentBar: 'bg-zinc-900',
  heroGlow: 'from-zinc-950 via-zinc-900 to-zinc-800',
};

/** Returns cohesive architectural monochrome classes for an event category. */
export function getCategoryTheme(category: string): CategoryTheme {
  return CATEGORY_THEMES[category.trim().toLowerCase()] ?? DEFAULT_THEME;
}
