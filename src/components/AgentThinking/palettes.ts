import type {
  AgentAction,
  AgentActionMeta,
  ChromePaletteId,
  ChromeReflectionRamp,
  FerrofluidColorArc,
  FerrofluidPalette,
  LiquidColorPaletteId,
} from './types';

/**
 * Curated high-key liquid chrome finishes using 9-stop MatCap reflection ramps.
 * Shadow troughs stay lifted (0.50-0.66) so edges feel soft and native inside modern UIs.
 */
export const CHROME_PALETTES: Readonly<Record<ChromePaletteId, ChromeReflectionRamp>> = {
  'prism-chrome': {
    // Luminous mirror silver with vivid rainbow light refractions along curved shoulders
    r: '0.52 0.56 0.52 0.96 0.90 0.99 0.82 0.98 1.00',
    g: '0.90 0.62 0.56 0.62 0.93 0.94 0.97 0.99 1.00',
    b: '1.00 0.98 0.72 0.88 0.97 0.78 1.00 1.00 1.00',
    surfaceScale: 6.8,
    heightBlur: 4.5,
    sheen: 0.64,
    shimmerAccent: '#f0abfc',
  },
  'pearl-chrome': {
    // Airier opal platinum with gentler cyan, rose, and champagne dispersion
    r: '0.70 0.60 0.52 0.85 0.90 0.96 0.91 0.98 1.00',
    g: '0.89 0.65 0.56 0.71 0.93 0.96 0.97 0.99 1.00',
    b: '0.98 0.93 0.68 0.88 0.97 0.89 1.00 1.00 1.00',
    surfaceScale: 6.4,
    heightBlur: 4.5,
    sheen: 0.58,
    shimmerAccent: '#a5f3fc',
  },
  'satin-mercury': {
    // Quiet brushed liquid silver with a subtle cool ice-blue glint
    r: '0.78 0.62 0.54 0.76 0.88 0.94 0.94 0.98 1.00',
    g: '0.84 0.66 0.58 0.78 0.90 0.95 0.96 0.99 1.00',
    b: '0.92 0.76 0.66 0.86 0.94 0.94 0.99 1.00 1.00',
    surfaceScale: 5.8,
    heightBlur: 4.6,
    sheen: 0.52,
    shimmerAccent: '#cbd5e1',
  },
  'rose-chrome': {
    // Warm pearlescent champagne chrome with peach, rose, and lilac reflections
    r: '0.86 0.72 0.58 0.94 0.95 0.98 0.94 0.99 1.00',
    g: '0.78 0.58 0.50 0.74 0.89 0.94 0.92 0.97 1.00',
    b: '0.92 0.78 0.62 0.84 0.88 0.84 0.98 0.98 1.00',
    surfaceScale: 6.2,
    heightBlur: 4.5,
    sheen: 0.58,
    shimmerAccent: '#fda4af',
  },
};

/** Analogous 4-hue liquid palettes designed to mix cleanly in sRGB without muddy midtones. */
export const LIQUID_COLOR_PALETTES: Readonly<
  Record<LiquidColorPaletteId, FerrofluidColorArc>
> = {
  prism: {
    hues: ['#38bdf8', '#6366f1', '#a855f7', '#f472b6'],
    shimmerAccent: '#a78bfa',
  },
  sunset: {
    hues: ['#fde047', '#fb923c', '#fb7185', '#d946ef'],
    shimmerAccent: '#fb923c',
  },
  lagoon: {
    hues: ['#6ee7b7', '#14b8a6', '#22d3ee', '#3b82f6'],
    shimmerAccent: '#22d3ee',
  },
};

/**
 * All 9 contextual agent actions ordered deliberately along the
 * Concrete Near-Shape -> Fluid Exploratory -> Creative Abstraction spectrum.
 */
export const AGENT_ACTIONS: readonly AgentActionMeta[] = [
  {
    id: 'coding',
    title: 'Coding',
    defaultLabel: 'Coding',
    sampleDetail: 'Structuring AgentThinkingIcon.tsx',
    tier: 'concrete',
    nearShape: 'Sculpted < · >',
    description: 'Two bold liquid chevrons breathing around a pulsing central core',
    semanticColors: {
      hues: ['#6ee7b7', '#10b981', '#14b8a6', '#38bdf8'],
      shimmerAccent: '#34d399',
    },
  },
  {
    id: 'executing',
    title: 'Executing',
    defaultLabel: 'Running',
    sampleDetail: 'Verifying TypeScript and Vite bundle',
    tier: 'concrete',
    nearShape: 'Molten tri-rotor',
    description: 'Three plump chrome turbine lobes rotating smoothly around a hub',
    semanticColors: {
      hues: ['#fde047', '#f59e0b', '#f97316', '#fb7185'],
      shimmerAccent: '#fb923c',
    },
  },
  {
    id: 'analyzing',
    title: 'Analyzing',
    defaultLabel: 'Analyzing',
    sampleDetail: 'Measuring signal variance across runs',
    tier: 'concrete',
    nearShape: '3 magnetic peaks',
    description: 'Three lush Rosensweig peaks rising and melting into a shared pool',
    semanticColors: {
      hues: ['#fef08a', '#fbbf24', '#fb923c', '#f472b6'],
      shimmerAccent: '#fbbf24',
    },
  },
  {
    id: 'planning',
    title: 'Planning',
    defaultLabel: 'Planning',
    sampleDetail: 'Mapping execution branches and milestones',
    tier: 'fluid',
    nearShape: 'Branching fork',
    description: 'Bold impulses flowing from a root and splitting into two milestones',
    semanticColors: {
      hues: ['#7dd3fc', '#38bdf8', '#6366f1', '#a78bfa'],
      shimmerAccent: '#818cf8',
    },
  },
  {
    id: 'reading',
    title: 'Reading',
    defaultLabel: 'Reading',
    sampleDetail: 'Scanning API documentation line by line',
    tier: 'fluid',
    nearShape: '2 rippling bars',
    description: 'Two bold prose capsules swept sequentially by a glossy reading swell',
    semanticColors: {
      hues: ['#fda4af', '#f472b6', '#d946ef', '#a855f7'],
      shimmerAccent: '#f472b6',
    },
  },
  {
    id: 'researching',
    title: 'Researching',
    defaultLabel: 'Researching',
    sampleDetail: 'Cross-referencing primary sources',
    tier: 'fluid',
    nearShape: 'Hollow mirror lens',
    description: 'Plump hollow magnifying lens gliding smoothly past a drawn source',
    semanticColors: {
      hues: ['#67e8f9', '#06b6d4', '#3b82f6', '#6366f1'],
      shimmerAccent: '#22d3ee',
    },
  },
  {
    id: 'writing',
    title: 'Writing',
    defaultLabel: 'Writing',
    sampleDetail: 'Drafting response and examples',
    tier: 'abstract',
    nearShape: 'Liquid nib & ink',
    description: 'Sculpted teardrop nib pulling a bold liquid ink stroke beneath it',
    semanticColors: {
      hues: ['#7dd3fc', '#3b82f6', '#6366f1', '#c084fc'],
      shimmerAccent: '#60a5fa',
    },
  },
  {
    id: 'reasoning',
    title: 'Reasoning',
    defaultLabel: 'Thinking',
    sampleDetail: 'Weighing architectural trade-offs',
    tier: 'abstract',
    nearShape: '4-lobe synapse',
    description: 'Plump central core stretching and re-absorbing four orbiting lobes',
    semanticColors: {
      hues: ['#38bdf8', '#6366f1', '#a855f7', '#f472b6'],
      shimmerAccent: '#c084fc',
    },
  },
  {
    id: 'creating',
    title: 'Creating',
    defaultLabel: 'Ideating',
    sampleDetail: 'Synthesizing novel concepts and directions',
    tier: 'abstract',
    nearShape: 'Freeform sculpture',
    description: 'Four bold orbs on prime-ratio orbits endlessly inventing fluid forms',
    semanticColors: {
      hues: ['#fde047', '#fb7185', '#c084fc', '#38bdf8'],
      shimmerAccent: '#fb7185',
    },
  },
] as const;

export const AGENT_ACTION_MAP: Readonly<Record<AgentAction, AgentActionMeta>> =
  AGENT_ACTIONS.reduce(
    (map, item) => {
      map[item.id] = item;
      return map;
    },
    {} as Record<AgentAction, AgentActionMeta>,
  );

export function isChromePalette(
  palette: FerrofluidPalette,
): palette is ChromePaletteId {
  return Object.prototype.hasOwnProperty.call(CHROME_PALETTES, palette);
}

export function resolveLiquidColorArc(
  action: AgentAction,
  palette: FerrofluidPalette,
): FerrofluidColorArc | null {
  if (palette === 'monochrome' || isChromePalette(palette)) return null;
  if (palette === 'semantic') return AGENT_ACTION_MAP[action].semanticColors;
  return LIQUID_COLOR_PALETTES[palette];
}

export function resolveShimmerAccent(
  action: AgentAction,
  palette: FerrofluidPalette,
): string {
  if (palette === 'monochrome') return 'currentColor';
  if (isChromePalette(palette)) return CHROME_PALETTES[palette].shimmerAccent;
  if (palette === 'semantic') return AGENT_ACTION_MAP[action].semanticColors.shimmerAccent;
  return LIQUID_COLOR_PALETTES[palette].shimmerAccent;
}
