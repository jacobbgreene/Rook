import type { CSSProperties } from 'react';

/** Supported AI agent activity states ordered from concrete to abstract. */
export type AgentAction =
  | 'coding'
  | 'executing'
  | 'analyzing'
  | 'planning'
  | 'reading'
  | 'researching'
  | 'writing'
  | 'reasoning'
  | 'creating';

/** Visual abstraction tier along the concrete near-shape -> creative spectrum. */
export type AbstractionTier = 'concrete' | 'fluid' | 'abstract';

/** Controls metaball surface tension tightness. */
export type FerrofluidViscosity = 'crisp' | 'fluid' | 'gooey';

/** Controls pigment diffusion radius when using flat liquid-color palettes. */
export type FerrofluidColorBlend = 'soft' | 'liquid' | 'silky';

/** Metallic chrome reflection finishes rendered via SVG MatCap lighting ramps. */
export type ChromePaletteId =
  | 'prism-chrome'
  | 'pearl-chrome'
  | 'satin-mercury'
  | 'rose-chrome';

/** Flat multi-hue liquid color palettes rendered via decoupled color diffusion. */
export type LiquidColorPaletteId = 'prism' | 'sunset' | 'lagoon';

/** All supported material finishes and color palettes. */
export type FerrofluidPalette =
  | ChromePaletteId
  | LiquidColorPaletteId
  | 'semantic'
  | 'monochrome';

/**
 * 1D MatCap studio reflection curve mapped across surface-normal dot light (0..1).
 * Each channel is a space-separated list of normalized [0..1] tableValues for <feComponentTransfer>.
 */
export interface ChromeReflectionRamp {
  /** Red channel reflection tableValues */
  r: string;
  /** Green channel reflection tableValues */
  g: string;
  /** Blue channel reflection tableValues */
  b: string;
  /** Surface normal slope steepness for <feDiffuseLighting> */
  surfaceScale: number;
  /** Gaussian smoothing radius creating the pillowy liquid dome heightfield */
  heightBlur: number;
  /** Specular mirror sheen blend factor (0..1) */
  sheen: number;
  /** Representative highlight tint for the indicator's sweeping text wave */
  shimmerAccent: string;
}

/** Four analogous hues distributed across shapes for smooth sRGB liquid blending. */
export interface FerrofluidColorArc {
  /** Four ordered analogous CSS hex colors */
  hues: readonly [string, string, string, string];
  /** Representative highlight tint for the indicator's sweeping text wave */
  shimmerAccent: string;
}

/** Descriptive metadata for each contextual agent action. */
export interface AgentActionMeta {
  readonly id: AgentAction;
  readonly title: string;
  readonly defaultLabel: string;
  readonly sampleDetail: string;
  readonly tier: AbstractionTier;
  readonly nearShape: string;
  readonly description: string;
  readonly semanticColors: FerrofluidColorArc;
}

export interface AgentThinkingIconProps {
  /** Contextual AI action determining the ferrofluid near-shape and motion */
  action: AgentAction;
  /** Rendered width and height in pixels (default: 22) */
  size?: number;
  /** Tempo multiplier clamped to [0.25, 3] (default: 1) */
  speed?: number;
  /** Metaball surface tension tightness (default: 'fluid') */
  viscosity?: FerrofluidViscosity;
  /** Pigment diffusion width for flat liquid-color palettes (default: 'silky') */
  colorBlend?: FerrofluidColorBlend;
  /** Material finish or color palette (default: 'prism-chrome') */
  palette?: FerrofluidPalette;
  /** Custom 4-hue liquid color arc override (disables chrome shading when set) */
  customColors?: FerrofluidColorArc;
  /** Custom chrome reflection ramp override */
  customChrome?: ChromeReflectionRamp;
  /** CSS color override used when palette="monochrome" */
  color?: string;
  /** Pause all animations cleanly in place */
  paused?: boolean;
  /** Mark SVG as purely decorative (sets aria-hidden="true") */
  decorative?: boolean;
  /** Accessible label when decorative is false (defaults to action's defaultLabel) */
  ariaLabel?: string;
  /** Additional CSS class name applied to the root <svg> */
  className?: string;
  /** Optional inline styles merged safely with internal animation custom properties */
  style?: CSSProperties;
}

export interface AgentThinkingIndicatorProps {
  /** Active AI agent action */
  action: AgentAction;
  /** Primary status text (defaults to the action's concise label) */
  label?: string;
  /** Optional secondary context line (e.g., active file, query, or tool name) */
  detail?: string;
  /** Container chrome level (default: 'inline') */
  variant?: 'inline' | 'pill' | 'card';
  /** Icon pixel size override (default: 20 for inline/pill, 26 for card) */
  iconSize?: number;
  /** Tempo multiplier for both ferrofluid and text shimmer wave (default: 1) */
  speed?: number;
  /** Metaball surface tension tightness (default: 'fluid') */
  viscosity?: FerrofluidViscosity;
  /** Pigment diffusion width for flat liquid-color palettes (default: 'silky') */
  colorBlend?: FerrofluidColorBlend;
  /** Material finish or color palette (default: 'prism-chrome') */
  palette?: FerrofluidPalette;
  /** Custom 4-hue liquid color arc override */
  customColors?: FerrofluidColorArc;
  /** Custom chrome reflection ramp override */
  customChrome?: ChromeReflectionRamp;
  /** Enable the smooth light-wave sweep across the status label (default: true) */
  shimmer?: boolean;
  /** Explicit override for the label's light-wave accent color */
  accentColor?: string;
  /** Optional elapsed duration in seconds */
  elapsedSeconds?: number;
  /** Pause both icon and text shimmer animations cleanly */
  paused?: boolean;
  /** Additional CSS class name applied to the outer container */
  className?: string;
  /** Optional inline styles merged safely with internal custom properties */
  style?: CSSProperties;
}
