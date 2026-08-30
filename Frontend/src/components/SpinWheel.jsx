import { useEffect, useRef, useState } from 'react';

const FULL_TURNS = 6;
const SPIN_MS = 6000;

/** Brand-derived segment fills, alternating around the wheel. */
const FILLS = ['#503996', '#42c1c7', '#5c46ab', '#35a4a9', '#43307d', '#6bd0d5'];

/** Outer radius, in viewBox units, where a label starts. */
const LABEL_OUTER = 46;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;

/**
 * Point on the wheel edge at a given angle, in SVG coordinates.
 * 0deg points at 12 o'clock, angles increase clockwise.
 */
function edgePoint(angleDeg, radius) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return [50 + radius * Math.cos(rad), 50 + radius * Math.sin(rad)];
}

/**
 * Sizing that keeps a wheel readable whether it holds 5 names or 500.
 *
 * Labels run along their spoke, so the segment's angular width limits how
 * TALL the text can be, while the radial span limits how LONG it can be.
 */
function metrics(count, longestName) {
  const segmentAngle = 360 / count;

  // A wedge is narrowest at its inner end, so that is where text height is
  // decided: labels that start further out sit in a wider part of the wedge
  // and can be larger, but have less radial room to run. Rather than guess,
  // try the range and keep the biggest text that still fits the longest name.
  const target = Math.min(24, Math.max(longestName, 6));
  let best = null;
  let fallback = null;

  for (let inner = 10; inner <= 36; inner += 1) {
    const fontSize = Math.min(3.4, ((2 * Math.PI * inner) / count) * 0.82);
    const maxChars = Math.floor((LABEL_OUTER - inner) / (fontSize * 0.52));

    if (!fallback || fontSize > fallback.fontSize) fallback = { fontSize, maxChars };
    if (maxChars >= target && (!best || fontSize > best.fontSize)) best = { fontSize, maxChars };
  }

  // Nothing fits the longest name whole — take the largest text and truncate.
  const chosen = best || fallback;

  return {
    segmentAngle,
    fontSize: chosen.fontSize,
    maxChars: Math.max(5, chosen.maxChars),
    strokeWidth: Math.max(0.04, Math.min(0.4, 14 / count)),
    // Past a few hundred names the text is thinner than a hairline; the wedges
    // and the winner highlight carry the wheel from there.
    showLabels: chosen.fontSize > 0.5,
  };
}

/**
 * A gameshow wheel that lands on a winner decided elsewhere.
 *
 * The result is never chosen here — `winnerIndex` comes from the server, and
 * the wheel is rotated so that segment finishes under the pointer.
 *
 * @param {object} props
 * @param {Array<{name: string, employeeId: string}>} props.segments - Every entrant.
 * @param {number|null} props.winnerIndex - Segment to land on, or null when idle.
 * @param {number} props.spinToken - Change this to trigger a new spin.
 * @param {Function} props.onSettled - Called once the wheel stops.
 */
export default function SpinWheel({ segments, winnerIndex, spinToken, onSettled }) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [settledIndex, setSettledIndex] = useState(null);
  const turnsRef = useRef(0);
  const settleTimer = useRef(null);

  const safeSegments = Array.isArray(segments) && segments.length > 0
    ? segments
    : [{ name: 'Ready to spin', employeeId: '' }];

  const count = Math.max(safeSegments.length, 1);
  const longestName = safeSegments.reduce((max, segment) => Math.max(max, (segment?.name || '').length), 6);
  const { segmentAngle, fontSize, maxChars, strokeWidth, showLabels } = metrics(count, longestName);

  useEffect(() => {
    if (spinToken === 0 || winnerIndex === null || winnerIndex === undefined) return undefined;

    setSettledIndex(null);

    // Land the winning segment's centre under the pointer at 12 o'clock, with a
    // little jitter so it never stops dead centre twice running.
    const jitter = (Math.random() - 0.5) * segmentAngle * 0.6;
    const target = -(winnerIndex * segmentAngle + segmentAngle / 2) + jitter;
    turnsRef.current += FULL_TURNS;
    const next = turnsRef.current * 360 + target;

    if (prefersReducedMotion()) {
      setRotation(next);
      setSettledIndex(winnerIndex);
      onSettled?.();
      return undefined;
    }

    setSpinning(true);
    setRotation(next);
    settleTimer.current = setTimeout(() => {
      setSpinning(false);
      setSettledIndex(winnerIndex);
      onSettled?.();
    }, SPIN_MS);

    return () => clearTimeout(settleTimer.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinToken]);

  return (
    <div className="wheel">
      <div className="wheel__pointer" aria-hidden="true" />
      <svg
        className="wheel__svg"
        viewBox="0 0 100 100"
        role="img"
        aria-label={`Prize wheel showing ${count} names`}
        direction="ltr"
        style={{ direction: 'ltr' }}
      >
        <g
          direction="ltr"
          style={{
            direction: 'ltr',
            transform: `rotate(${rotation}deg)`,
            transformOrigin: '50% 50%',
            transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.16, 1, 0.3, 1)` : 'none',
          }}
        >
          {safeSegments.map((segment, index) => {
            const start = index * segmentAngle;
            const end = start + segmentAngle;
            const [x1, y1] = edgePoint(start, 48);
            const [x2, y2] = edgePoint(end, 48);
            const largeArc = segmentAngle > 180 ? 1 : 0;
            const mid = start + segmentAngle / 2;
            const isWinner = settledIndex === index;
            const segName = segment?.name || '';
            const label =
              segName.length > maxChars
                ? `${segName.slice(0, maxChars - 1)}…`
                : segName;


            return (
              <g key={segment.entryId || index}>
                <path
                  d={
                    count === 1
                      ? 'M 50 2 A 48 48 0 1 1 49.9 2 Z'
                      : `M 50 50 L ${x1} ${y1} A 48 48 0 ${largeArc} 1 ${x2} ${y2} Z`
                  }
                  fill={isWinner ? '#ffd166' : FILLS[index % FILLS.length]}
                  stroke={isWinner ? '#ffffff' : '#ffffff'}
                  strokeWidth={isWinner ? Math.max(strokeWidth, 0.5) : strokeWidth}
                  className={isWinner ? 'wheel__segment wheel__segment--won' : 'wheel__segment'}
                />
                {showLabels && (
                  <text
                    x="0"
                    y="0"
                    fill={isWinner ? '#1f1b2e' : '#ffffff'}
                    fontSize={fontSize}
                    fontWeight={isWinner ? 700 : 600}
                    dominantBaseline="middle"
                    textAnchor="start"
                    direction="ltr"
                    style={{ direction: 'ltr', unicodeBidi: 'plaintext' }}
                    /* Sit the label on its own spoke, reading from rim to hub. */
                    transform={`rotate(${mid} 50 50) translate(50 ${50 - LABEL_OUTER}) rotate(90)`}
                  >
                    {label}
                  </text>
                )}
              </g>
            );
          })}
        </g>
        <circle cx="50" cy="50" r="7" fill="#ffffff" stroke="#e2e0ea" strokeWidth="0.6" />
      </svg>
    </div>
  );
}
