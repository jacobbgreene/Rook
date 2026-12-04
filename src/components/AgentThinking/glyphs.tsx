import type { ComponentType } from 'react';
import type { AgentAction } from './types';

export interface GlyphChannels {
  readonly c1: string;
  readonly c2: string;
  readonly c3: string;
  readonly c4: string;
}

export interface GlyphProps {
  readonly channels: GlyphChannels;
}

/* ==========================================================================
   Concrete Tier — Tight Magnetic Near-Shapes
   ========================================================================== */

/** Coding: two bold opposing chevrons framing a vertically pulsing core. */
function CodingGlyph({ channels: c }: GlyphProps) {
  return (
    <g>
      <g className="ff-code-left">
        <circle cx="19" cy="18" r="6" fill={c.c1} />
        <circle cx="11" cy="32" r="6.5" fill={c.c2} />
        <circle cx="19" cy="46" r="6" fill={c.c3} />
      </g>
      <g className="ff-code-right">
        <circle cx="45" cy="18" r="6" fill={c.c2} />
        <circle cx="53" cy="32" r="6.5" fill={c.c3} />
        <circle cx="45" cy="46" r="6" fill={c.c4} />
      </g>
      <g transform="translate(32, 32)">
        <circle cx="0" cy="0" r="6" fill={c.c1} className="ff-code-core" />
      </g>
    </g>
  );
}

/** Executing: three plump turbine lobes rotating smoothly around a central hub. */
function ExecutingGlyph({ channels: c }: GlyphProps) {
  const lobes = [
    { deg: 0, fill: c.c1 },
    { deg: 120, fill: c.c2 },
    { deg: 240, fill: c.c4 },
  ] as const;

  return (
    <g transform="translate(32, 32)">
      <circle cx="0" cy="0" r="8.6" fill={c.c3} className="ff-rotor-hub" />
      <g className="ff-rotor-spin">
        {lobes.map(({ deg, fill }) => (
          <g key={deg} transform={`rotate(${deg})`}>
            <circle cx="0" cy="0" r="7.8" fill={fill} className="ff-rotor-lobe" />
          </g>
        ))}
      </g>
    </g>
  );
}

/** Analyzing: three lush Rosensweig ferrofluid peaks rising from a shared pool. */
function AnalyzingGlyph({ channels: c }: GlyphProps) {
  const peaks = [
    { x: 15, cls: 'ff-peak-1', stem: c.c2, tip: c.c1 },
    { x: 32, cls: 'ff-peak-2', stem: c.c3, tip: c.c2 },
    { x: 49, cls: 'ff-peak-3', stem: c.c3, tip: c.c4 },
  ] as const;

  return (
    <g>
      <circle cx="15" cy="48" r="7.2" fill={c.c2} />
      <circle cx="23.5" cy="49" r="6.2" fill={c.c2} />
      <circle cx="32" cy="48" r="7.4" fill={c.c3} />
      <circle cx="40.5" cy="49" r="6.2" fill={c.c3} />
      <circle cx="49" cy="48" r="7.2" fill={c.c4} />

      {peaks.map(({ x, cls, stem, tip }) => (
        <g key={x} transform={`translate(${x}, 46)`}>
          <circle cx="0" cy="0" r="6.2" fill={stem} className={`ff-peak-stem ${cls}`} />
          <circle cx="0" cy="0" r="6.6" fill={tip} className={`ff-peak-tip ${cls}`} />
        </g>
      ))}
    </g>
  );
}

/* ==========================================================================
   Fluid / Exploratory Tier — Organic Near-Shapes in Motion
   ========================================================================== */

/** Planning: minimal 3-node fork with two bold splitting liquid impulses. */
function PlanningGlyph({ channels: c }: GlyphProps) {
  return (
    <g>
      <g transform="translate(14, 32)">
        <circle cx="0" cy="0" r="7.6" fill={c.c1} className="ff-plan-root" />
      </g>
      <circle cx="49" cy="18" r="7.4" fill={c.c3} />
      <circle cx="49" cy="46" r="7.4" fill={c.c4} />
      <circle cx="0" cy="0" r="6.8" fill={c.c2} className="ff-plan-upper" />
      <circle cx="0" cy="0" r="6.8" fill={c.c3} className="ff-plan-lower" />
    </g>
  );
}

/** Reading: two bold prose capsules swept sequentially by a glossy reading swell. */
function ReadingGlyph({ channels: c }: GlyphProps) {
  return (
    <g>
      <circle cx="16" cy="21" r="6.6" fill={c.c1} />
      <circle cx="32" cy="21" r="6.6" fill={c.c2} />
      <circle cx="48" cy="21" r="6.6" fill={c.c3} />

      <circle cx="16" cy="43" r="6.6" fill={c.c2} />
      <circle cx="34" cy="43" r="6.6" fill={c.c4} />

      <circle cx="0" cy="0" r="8" fill={c.c1} className="ff-read-swell" />
    </g>
  );
}

/** Researching: hollow plump magnifying lens gliding smoothly past a drawn source. */
function ResearchingGlyph({ channels: c }: GlyphProps) {
  return (
    <g>
      <g transform="translate(11, 51)">
        <circle cx="0" cy="0" r="5.8" fill={c.c4} className="ff-research-orb" />
      </g>

      <g className="ff-research-lens">
        <circle
          cx="27"
          cy="26"
          r="11.2"
          fill="none"
          stroke={c.c1}
          strokeWidth="7.8"
        />
        <circle cx="39.5" cy="38.5" r="6.2" fill={c.c2} />
        <circle cx="47" cy="46" r="5.6" fill={c.c3} />
      </g>
    </g>
  );
}

/* ==========================================================================
   Expressive & Creative Tier — Increasingly Abstract Fluidity
   ========================================================================== */

/** Writing: sculpted teardrop nib pulling a bold liquid ink stroke beneath it. */
function WritingGlyph({ channels: c }: GlyphProps) {
  return (
    <g>
      <g transform="translate(15, 47)">
        <circle cx="0" cy="0" r="6.5" fill={c.c1} className="ff-ink-drop ff-ink-a" />
      </g>
      <g transform="translate(31, 47)">
        <circle cx="0" cy="0" r="6.5" fill={c.c2} className="ff-ink-drop ff-ink-b" />
      </g>
      <g transform="translate(47, 47)">
        <circle cx="0" cy="0" r="6.5" fill={c.c4} className="ff-ink-drop ff-ink-c" />
      </g>

      <g className="ff-write-nib">
        <circle cx="0" cy="0" r="6.2" fill={c.c1} />
        <circle cx="6.5" cy="-9.5" r="8.4" fill={c.c3} />
      </g>
    </g>
  );
}

/** Reasoning: plump central core stretching and re-absorbing four orbiting lobes. */
function ReasoningGlyph({ channels: c }: GlyphProps) {
  const lobes = [
    { deg: 0, fill: c.c1 },
    { deg: 90, fill: c.c2 },
    { deg: 180, fill: c.c3 },
    { deg: 270, fill: c.c4 },
  ] as const;

  return (
    <g transform="translate(32, 32)">
      <circle cx="0" cy="0" r="9.8" fill={c.c2} className="ff-reason-core" />
      <g className="ff-reason-spin">
        {lobes.map(({ deg, fill }, index) => (
          <g key={deg} transform={`rotate(${deg})`}>
            <circle
              cx="0"
              cy="0"
              r="7.4"
              fill={fill}
              className="ff-reason-lobe"
              style={{
                animationDelay: `calc(${(-index * 0.42).toFixed(2)}s / var(--at-speed))`,
              }}
            />
          </g>
        ))}
      </g>
    </g>
  );
}

/** Creating: four bold freeform orbs on prime-ratio orbits inventing fluid forms. */
function CreatingGlyph({ channels: c }: GlyphProps) {
  return (
    <g transform="translate(32, 32)">
      <circle cx="0" cy="0" r="9.2" fill={c.c1} className="ff-create-1" />
      <circle cx="0" cy="0" r="8.2" fill={c.c4} className="ff-create-2" />
      <circle cx="0" cy="0" r="7.6" fill={c.c3} className="ff-create-3" />
      <circle cx="0" cy="0" r="7.2" fill={c.c2} className="ff-create-4" />
    </g>
  );
}

export const FERROFLUID_GLYPHS: Readonly<Record<AgentAction, ComponentType<GlyphProps>>> = {
  coding: CodingGlyph,
  executing: ExecutingGlyph,
  analyzing: AnalyzingGlyph,
  planning: PlanningGlyph,
  reading: ReadingGlyph,
  researching: ResearchingGlyph,
  writing: WritingGlyph,
  reasoning: ReasoningGlyph,
  creating: CreatingGlyph,
};
