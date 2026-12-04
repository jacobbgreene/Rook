import { memo, type CSSProperties } from 'react';
import { AgentThinkingIcon } from './AgentThinkingIcon';
import { AGENT_ACTION_MAP, resolveShimmerAccent } from './palettes';
import type { AgentThinkingIndicatorProps } from './types';
import './agent-thinking.css';

function formatElapsed(seconds: number): string {
  const safe = Math.max(0, Number.isFinite(seconds) ? seconds : 0);
  if (safe < 60) return `${safe.toFixed(1)}s`;
  const mins = Math.floor(safe / 60);
  const rem = Math.floor(safe % 60);
  return `${mins}m ${rem}s`;
}

function clampSpeed(speed: number): number {
  if (!Number.isFinite(speed)) return 1;
  return Math.max(0.25, Math.min(3, speed));
}

function cx(...classes: Array<string | false | undefined>): string {
  return classes.filter(Boolean).join(' ');
}

/**
 * Contextual AI thinking status indicator pairing a Prism-Chrome ferrofluid mark
 * with a smoothly sweeping light-wave text animation and spring morph transitions
 * between actions.
 */
export const AgentThinkingIndicator = memo(function AgentThinkingIndicator({
  action,
  label,
  detail,
  variant = 'inline',
  iconSize,
  speed = 1,
  viscosity = 'fluid',
  colorBlend = 'silky',
  palette = 'prism-chrome',
  customColors,
  customChrome,
  shimmer = true,
  accentColor,
  elapsedSeconds,
  paused = false,
  className,
  style,
}: AgentThinkingIndicatorProps) {
  const meta = AGENT_ACTION_MAP[action];
  const resolvedLabel = label ?? meta.defaultLabel;
  const resolvedSize = iconSize ?? (variant === 'card' ? 26 : 20);
  const resolvedSpeed = clampSpeed(speed);
  const resolvedAccent =
    accentColor ??
    customColors?.shimmerAccent ??
    customChrome?.shimmerAccent ??
    resolveShimmerAccent(action, palette);

  const rootStyle = {
    ...style,
    '--at-accent': resolvedAccent,
    '--at-speed': resolvedSpeed,
  } as CSSProperties;

  return (
    <div
      role="status"
      aria-live="polite"
      style={rootStyle}
      className={cx(
        'at-indicator',
        `at-indicator--${variant}`,
        paused && 'at-indicator--paused',
        className,
      )}
    >
      <span key={action} className="at-indicator__icon-wrap">
        <AgentThinkingIcon
          action={action}
          size={resolvedSize}
          speed={resolvedSpeed}
          viscosity={viscosity}
          colorBlend={colorBlend}
          palette={palette}
          customColors={customColors}
          customChrome={customChrome}
          paused={paused}
          decorative
        />
      </span>

      <div key={`${action}-${resolvedLabel}`} className="at-indicator__content">
        <div className="at-indicator__header">
          <span
            className={cx(
              'at-indicator__label',
              shimmer && 'at-indicator__label--shimmer',
            )}
          >
            {resolvedLabel}
          </span>
          {elapsedSeconds !== undefined && (
            <span className="at-indicator__elapsed">
              {formatElapsed(elapsedSeconds)}
            </span>
          )}
        </div>
        {detail && <span className="at-indicator__detail">{detail}</span>}
      </div>
    </div>
  );
});

AgentThinkingIndicator.displayName = 'AgentThinkingIndicator';
