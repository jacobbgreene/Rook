import { memo, useId, type CSSProperties } from 'react';
import { FERROFLUID_GLYPHS, type GlyphChannels } from './glyphs';
import {
  AGENT_ACTION_MAP,
  CHROME_PALETTES,
  isChromePalette,
  resolveLiquidColorArc,
} from './palettes';
import type {
  AgentThinkingIconProps,
  FerrofluidColorBlend,
  FerrofluidViscosity,
} from './types';
import './agent-thinking.css';

interface ViscosityConfig {
  readonly blur: number;
  /** Alpha cutoff threshold in [0..1] where the liquid boundary sits */
  readonly threshold: number;
}

const VISCOSITY_CONFIGS: Readonly<Record<FerrofluidViscosity, ViscosityConfig>> = {
  crisp: { blur: 2.4, threshold: 0.381 },
  fluid: { blur: 3.0, threshold: 0.389 },
  gooey: { blur: 3.6, threshold: 0.389 },
};

const COLOR_BLEND_RADIUS: Readonly<Record<FerrofluidColorBlend, number>> = {
  soft: 4.5,
  liquid: 6.5,
  silky: 8.6,
};

const SOLID_WHITE_CHANNELS: GlyphChannels = {
  c1: '#ffffff',
  c2: '#ffffff',
  c3: '#ffffff',
  c4: '#ffffff',
};

const MONOCHROME_CHANNELS: GlyphChannels = {
  c1: 'currentColor',
  c2: 'currentColor',
  c3: 'currentColor',
  c4: 'currentColor',
};

const VIEWBOX_SIZE = 64;
const SQRT_TWO_PI = Math.sqrt(2 * Math.PI);

/**
 * Computes a size-calibrated metaball alpha-threshold matrix.
 *
 * A fixed high slope (e.g. 19) crushes the alpha ramp into ~0.1px on small
 * 16px-24px icons, causing jagged 1-bit pixelation. Scaling the slope linearly
 * with display size keeps a consistent ~0.55px anti-aliased edge at every size.
 */
function buildMetaballMatrix(size: number, viscosity: FerrofluidViscosity): string {
  const { blur, threshold } = VISCOSITY_CONFIGS[viscosity];
  const preEdgeSlopePerVb = 1 / (SQRT_TWO_PI * blur);
  const preEdgeSlopePerCssPx = preEdgeSlopePerVb * (VIEWBOX_SIZE / size);
  const slope = Math.max(4.2, Math.min(18, 1.55 / preEdgeSlopePerCssPx));
  const intercept = 0.5 - threshold * slope;
  return `1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 ${slope.toFixed(2)} ${intercept.toFixed(2)}`;
}

function clampSpeed(speed: number): number {
  if (!Number.isFinite(speed)) return 1;
  return Math.max(0.25, Math.min(3, speed));
}

function sanitizeSize(size: number): number {
  return Number.isFinite(size) && size > 0 ? size : 22;
}

function cx(...classes: Array<string | false | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * Minimalist Prism-Chrome Ferrofluid SVG mark crafted for small UI surfaces.
 *
 * Uses a size-calibrated anti-aliased metaball contour paired with either:
 * - High-key MatCap chrome reflections with rainbow light refractions (default)
 * - Decoupled wide-diffusion liquid color blending
 * - Pure currentColor monochrome
 */
export const AgentThinkingIcon = memo(function AgentThinkingIcon({
  action,
  size = 22,
  speed = 1,
  viscosity = 'fluid',
  colorBlend = 'silky',
  palette = 'prism-chrome',
  customColors,
  customChrome,
  color,
  paused = false,
  decorative = false,
  ariaLabel,
  className,
  style,
}: AgentThinkingIconProps) {
  const uid = useId().replace(/:/g, '');
  const filterId = `ff-mat-${uid}`;

  const Glyph = FERROFLUID_GLYPHS[action];
  const meta = AGENT_ACTION_MAP[action];
  const chromeRamp = customColors
    ? null
    : (customChrome ?? (isChromePalette(palette) ? CHROME_PALETTES[palette] : null));
  const colorRecipe = chromeRamp
    ? null
    : (customColors ?? resolveLiquidColorArc(action, palette));

  const resolvedSize = sanitizeSize(size);
  const resolvedSpeed = clampSpeed(speed);
  const { blur } = VISCOSITY_CONFIGS[viscosity];
  const metaballMatrix = buildMetaballMatrix(resolvedSize, viscosity);
  const colorBlur = COLOR_BLEND_RADIUS[colorBlend];

  // Gently increase dome smoothing and de-speckle lighting on sub-32px icons
  // so 3x3 Sobel normal kernels never produce blocky artifacts.
  const effectiveHeightBlur = chromeRamp
    ? +(chromeRamp.heightBlur + Math.max(0, (32 - resolvedSize) * 0.06)).toFixed(2)
    : 0;
  const chromeSmoothBlur = resolvedSize < 36 ? 0.75 : 0.35;

  const channels: GlyphChannels = colorRecipe
    ? {
        c1: colorRecipe.hues[0],
        c2: colorRecipe.hues[1],
        c3: colorRecipe.hues[2],
        c4: colorRecipe.hues[3],
      }
    : chromeRamp
      ? SOLID_WHITE_CHANNELS
      : MONOCHROME_CHANNELS;

  const rootStyle = {
    ...style,
    '--at-speed': resolvedSpeed,
    ...(color !== undefined ? { color } : undefined),
  } as CSSProperties;

  const accessibilityProps = decorative
    ? ({ 'aria-hidden': true } as const)
    : ({ role: 'img', 'aria-label': ariaLabel ?? meta.defaultLabel } as const);

  return (
    <svg
      width={resolvedSize}
      height={resolvedSize}
      viewBox="0 0 64 64"
      shapeRendering="geometricPrecision"
      focusable="false"
      style={rootStyle}
      className={cx('at-icon', paused && 'at-icon--paused', className)}
      {...accessibilityProps}
    >
      <defs>
        <filter
          id={filterId}
          filterUnits="userSpaceOnUse"
          x="-16"
          y="-16"
          width="96"
          height="96"
          colorInterpolationFilters="sRGB"
        >
          {/* 1. Size-calibrated anti-aliased metaball silhouette */}
          <feGaussianBlur in="SourceGraphic" stdDeviation={blur} result="shapeBlur" />
          <feColorMatrix
            in="shapeBlur"
            mode="matrix"
            values={metaballMatrix}
            result="gooShape"
          />

          {chromeRamp && (
            <>
              {/* 2. Pillowy liquid dome heightfield across merged drops and bridges */}
              <feGaussianBlur
                in="gooShape"
                stdDeviation={effectiveHeightBlur}
                result="heightMap"
              />
              {/* 3. Grazing studio surface-normal projection */}
              <feDiffuseLighting
                in="heightMap"
                surfaceScale={chromeRamp.surfaceScale}
                diffuseConstant="1"
                lightingColor="#ffffff"
                result="normalDot"
              >
                <feDistantLight azimuth="225" elevation="42" />
              </feDiffuseLighting>
              {/* 4. High-key platinum + rainbow light refraction curve (de-speckled for small sizes) */}
              <feComponentTransfer in="normalDot" result="chromeMap">
                <feFuncR type="table" tableValues={chromeRamp.r} />
                <feFuncG type="table" tableValues={chromeRamp.g} />
                <feFuncB type="table" tableValues={chromeRamp.b} />
              </feComponentTransfer>
              <feGaussianBlur
                in="chromeMap"
                stdDeviation={chromeSmoothBlur}
                result="smoothChrome"
              />
              <feComposite
                in="smoothChrome"
                in2="gooShape"
                operator="in"
                result="chromeBody"
              />
              {/* 5. Glossy mirror crest sheen clipped cleanly inside the smooth silhouette */}
              <feSpecularLighting
                in="heightMap"
                surfaceScale="5.4"
                specularConstant="0.82"
                specularExponent="24"
                lightingColor="#ffffff"
                result="sheen"
              >
                <fePointLight x="18" y="12" z="38" />
              </feSpecularLighting>
              <feComposite
                in="sheen"
                in2="gooShape"
                operator="in"
                result="sheenClip"
              />
              <feComposite
                in="sheenClip"
                in2="chromeBody"
                operator="arithmetic"
                k1="0"
                k2={chromeRamp.sheen}
                k3="1"
                k4="0"
                result="shinyPrismChrome"
              />
            </>
          )}

          {colorRecipe && (
            <>
              {/* Decoupled wide liquid pigment diffusion clipped back to smooth contour */}
              <feGaussianBlur
                in="gooShape"
                stdDeviation={colorBlur}
                result="colorMix"
              />
              <feComponentTransfer in="colorMix" result="solidMix">
                <feFuncA type="linear" slope="24" intercept="0" />
              </feComponentTransfer>
              <feComposite
                in="solidMix"
                in2="gooShape"
                operator="in"
                result="liquid"
              />
            </>
          )}
        </filter>
      </defs>

      <g filter={`url(#${filterId})`} fill="currentColor">
        <Glyph channels={channels} />
      </g>
    </svg>
  );
});

AgentThinkingIcon.displayName = 'AgentThinkingIcon';

type ActionShortcutProps = Omit<AgentThinkingIconProps, 'action'>;

export const CodingIcon = (props: ActionShortcutProps) => (
  <AgentThinkingIcon action="coding" {...props} />
);
export const ExecutingIcon = (props: ActionShortcutProps) => (
  <AgentThinkingIcon action="executing" {...props} />
);
export const AnalyzingIcon = (props: ActionShortcutProps) => (
  <AgentThinkingIcon action="analyzing" {...props} />
);
export const PlanningIcon = (props: ActionShortcutProps) => (
  <AgentThinkingIcon action="planning" {...props} />
);
export const ReadingIcon = (props: ActionShortcutProps) => (
  <AgentThinkingIcon action="reading" {...props} />
);
export const ResearchingIcon = (props: ActionShortcutProps) => (
  <AgentThinkingIcon action="researching" {...props} />
);
export const WritingIcon = (props: ActionShortcutProps) => (
  <AgentThinkingIcon action="writing" {...props} />
);
export const ReasoningIcon = (props: ActionShortcutProps) => (
  <AgentThinkingIcon action="reasoning" {...props} />
);
export const CreatingIcon = (props: ActionShortcutProps) => (
  <AgentThinkingIcon action="creating" {...props} />
);
