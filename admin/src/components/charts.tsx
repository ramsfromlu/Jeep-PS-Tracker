import { useId, type ReactNode } from 'react';

/**
 * Small hand-written charts. No chart library (see docs/DECISIONS.md D022).
 * Every chart exposes a text equivalent and takes its colors from CSS variables
 * or real route colors supplied by the API — never invented palette constants.
 */

const ARC_RADIUS = 40;
const ARC_LENGTH = Math.PI * ARC_RADIUS;
const SPARK_WIDTH = 260;
const SPARK_HEIGHT = 60;
const SPARK_PAD = 3;

export function ArcGauge({
  value,
  max,
  label,
  hint,
  color = 'var(--primary)',
  format = (input: number) => String(input),
}: {
  value: number;
  max: number;
  label: string;
  hint?: string;
  color?: string;
  format?: (value: number) => string;
}): ReactNode {
  const filled = max > 0 ? Math.min(1, Math.max(0, value / max)) : 0;
  const summary = `${label}: ${format(value)}${hint ? `, ${hint}` : ''}`;

  return (
    <div className="duty-arc">
      <svg
        viewBox="0 0 100 62"
        width="96"
        height="60"
        role="img"
        aria-label={`${summary} of ${format(max)}`}
      >
        <path
          d="M 10 52 A 40 40 0 0 1 90 52"
          fill="none"
          stroke="var(--surface-muted)"
          strokeWidth="9"
          strokeLinecap="round"
        />
        <path
          d="M 10 52 A 40 40 0 0 1 90 52"
          fill="none"
          stroke={color}
          strokeWidth="9"
          strokeLinecap="round"
          strokeDasharray={`${filled * ARC_LENGTH} ${ARC_LENGTH}`}
        />
      </svg>
      <strong>{format(value)}</strong>
      <span>{label}</span>
      {hint ? <span className="small muted">{hint}</span> : null}
    </div>
  );
}

export interface BarSegment {
  key: string;
  value: number;
  color: string;
  label: string;
}

export interface BarColumn {
  label: string;
  segments: BarSegment[];
}

export function StackedBars({
  columns,
  label,
  format = (input: number) => String(input),
}: {
  columns: BarColumn[];
  label: string;
  format?: (value: number) => string;
}): ReactNode {
  const totals = columns.map((column) =>
    column.segments.reduce((sum, segment) => sum + Math.max(0, segment.value), 0),
  );
  const max = Math.max(1, ...totals);
  const summary = columns.length
    ? columns.map((column, index) => `${column.label}: ${format(totals[index] ?? 0)}`).join('; ')
    : 'No values';

  return (
    <div className="bars" role="img" aria-label={`${label}. ${summary}`}>
      {columns.map((column, index) => (
        <div className="bars__col" key={`${column.label}-${index}`}>
          <span className="bars__value">{(totals[index] ?? 0) > 0 ? format(totals[index] ?? 0) : ''}</span>
          <div className="bars__stack">
            {column.segments
              .filter((segment) => segment.value > 0)
              .map((segment) => (
                <span
                  key={segment.key}
                  className="bars__segment"
                  style={{
                    height: `${Math.min(100, (segment.value / max) * 100)}%`,
                    background: segment.color,
                  }}
                  title={`${segment.label}: ${format(segment.value)}`}
                />
              ))}
          </div>
          <span className="bars__label">{column.label}</span>
        </div>
      ))}
    </div>
  );
}

export function Sparkline({
  values,
  label,
  color = 'var(--primary)',
  format = (input: number) => String(input),
}: {
  values: number[];
  label: string;
  color?: string;
  format?: (value: number) => string;
}): ReactNode {
  const gradientId = useId().replace(/:/g, '');
  const max = Math.max(1, ...values);
  const step = values.length > 1 ? (SPARK_WIDTH - SPARK_PAD * 2) / (values.length - 1) : 0;
  const points = values.map((value, index) => ({
    x: SPARK_PAD + index * step,
    y: SPARK_HEIGHT - SPARK_PAD - (Math.max(0, value) / max) * (SPARK_HEIGHT - SPARK_PAD * 2),
  }));
  const line = points.map((point, index) => `${index === 0 ? 'M' : 'L'} ${point.x} ${point.y}`).join(' ');
  const firstPoint = points.at(0);
  const lastPoint = points.at(-1);
  const area = firstPoint && lastPoint
    ? `${line} L ${lastPoint.x} ${SPARK_HEIGHT} L ${firstPoint.x} ${SPARK_HEIGHT} Z`
    : '';
  const latest = values.at(-1) ?? 0;
  const summary = values.length
    ? `${format(latest)} most recent, peak ${format(max)}`
    : 'No values';

  return (
    <svg
      className="sparkline"
      viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}
      preserveAspectRatio="none"
      role="img"
      aria-label={`${label}. ${summary}`}
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.32" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {area ? <path d={area} fill={`url(#${gradientId})`} /> : null}
      {line ? <path d={line} fill="none" stroke={color} strokeWidth="2.5" strokeLinejoin="round" /> : null}
    </svg>
  );
}
