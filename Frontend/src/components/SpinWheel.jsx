import { useEffect, useMemo, useRef, useState } from 'react';
import { startSpinTicks } from '../utils/wheelAudio';

const FULL_TURNS = 6;
const SPIN_MS = 6000;

/**
 * Seven hues spread evenly across the full colour wheel (360/7), at a
 * lightness dark enough that the white segment labels stay readable against
 * every one of them, yellow included.
 */
const SPECTRUM = [0, 51, 103, 154, 206, 257, 309].map((hue) => `hsl(${hue}, 80%, 44%)`);

/**
 * One colour per segment, drawn from SPECTRUM in a shuffled order rather
 * than a smooth sweep around the wheel — a sequential rainbow reads as calm
 * and orderly; a scattered one reads as a proper game-show wheel. Re-shuffles
 * only when the entrant count changes, so colours hold still while the wheel
 * is idle, spinning, or being watched, and don't reshuffle on every render.
 * @param {number} count
 * @returns {Array<string>}
 */
function useScatteredFills(count) {
  return useMemo(() => {
    const fills = Array.from({ length: count }, (_, index) => SPECTRUM[index % SPECTRUM.length]);

    for (let i = fills.length - 1; i > 0; i -= 1) {
      const j = Math.floor(Math.random() * (i + 1));
      [fills[i], fills[j]] = [fills[j], fills[i]];
    }

    // A shuffle can still leave two identical colours side by side once count
    // exceeds seven — nudge those apart, including where the wheel wraps.
    for (let i = 1; i < fills.length; i += 1) {
      if (fills[i] === fills[i - 1]) {
        const swapWith = (i + 1) % fills.length;
        if (fills[swapWith] !== fills[i]) [fills[i], fills[swapWith]] = [fills[swapWith], fills[i]];
      }
    }
    if (fills.length > 2 && fills[0] === fills[fills.length - 1] && fills[1] !== fills[fills.length - 1]) {
      [fills[0], fills[1]] = [fills[1], fills[0]];
    }

    return fills;
  }, [count]);
}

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
 */
function metrics(count, longestName) {
  const segmentAngle = 360 / count;
  const target = Math.min(24, Math.max(longestName, 6));
  let best = null;
  let fallback = null;

  for (let inner = 10; inner <= 36; inner += 1) {
    const fontSize = Math.min(3.4, ((2 * Math.PI * inner) / count) * 0.82);
    const maxChars = Math.floor((LABEL_OUTER - inner) / (fontSize * 0.52));

    if (!fallback || fontSize > fallback.fontSize) fallback = { fontSize, maxChars };
    if (maxChars >= target && (!best || fontSize > best.fontSize)) best = { fontSize, maxChars };
  }

  const chosen = best || fallback;

  return {
    segmentAngle,
    fontSize: chosen.fontSize,
    maxChars: Math.max(5, chosen.maxChars),
    strokeWidth: Math.max(0.04, Math.min(0.4, 14 / count)),
    showLabels: chosen.fontSize > 0.5,
  };
}

/**
 * A gameshow wheel that lands on a winner decided elsewhere.
 *
 * @param {object} props
 * @param {Array<{name: string, employeeId: string}>} props.segments - Every entrant.
 * @param {number|null} props.winnerIndex - Segment to land on, or null when idle.
 * @param {number} props.spinToken - Change this to trigger a new spin.
 * @param {Function} props.onSettled - Called once the wheel stops.
 * @param {Function} [props.onSpinClick] - Called when the wheel or center hub is clicked.
 * @param {boolean} [props.canSpin] - Whether clicking the wheel is permitted.
 * @param {boolean} [props.isMuted] - Whether tick audio is muted.
 */
export default function SpinWheel({
  segments,
  winnerIndex,
  spinToken,
  onSettled,
  onSpinClick,
  canSpin = false,
  isMuted = false,
}) {
  const [rotation, setRotation] = useState(0);
  const [spinning, setSpinning] = useState(false);
  const [settledIndex, setSettledIndex] = useState(null);
  const turnsRef = useRef(0);
  const settleTimer = useRef(null);
  const audioStopRef = useRef(null);

  const safeSegments =
    Array.isArray(segments) && segments.length > 0
      ? segments
      : [{ name: 'Ready to spin', employeeId: '' }];

  const count = Math.max(safeSegments.length, 1);
  const longestName = safeSegments.reduce((max, segment) => Math.max(max, (segment?.name || '').length), 6);
  const { segmentAngle, fontSize, maxChars, strokeWidth, showLabels } = metrics(count, longestName);
  const fills = useScatteredFills(count);

  useEffect(() => {
    if (spinToken === 0 || winnerIndex === null || winnerIndex === undefined) {
      setSpinning(false);
      if (audioStopRef.current) {
        audioStopRef.current();
        audioStopRef.current = null;
      }
      return undefined;
    }

    setSettledIndex(null);

    // Stop any previous tick timer
    if (audioStopRef.current) {
      audioStopRef.current();
      audioStopRef.current = null;
    }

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

    // Start Web Audio decelerating ticks
    audioStopRef.current = startSpinTicks(SPIN_MS, isMuted);

    settleTimer.current = setTimeout(() => {
      if (audioStopRef.current) {
        audioStopRef.current();
        audioStopRef.current = null;
      }
      setSpinning(false);
      setSettledIndex(winnerIndex);
      onSettled?.();
    }, SPIN_MS);

    return () => {
      clearTimeout(settleTimer.current);
      if (audioStopRef.current) {
        audioStopRef.current();
        audioStopRef.current = null;
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinToken]);

  const handleWheelClick = () => {
    if (canSpin && !spinning) {
      onSpinClick?.();
    }
  };


  return (
    <div
      className={`wheel ${canSpin && !spinning ? 'wheel--interactive' : ''}`}
      onClick={handleWheelClick}
      role={canSpin && !spinning ? 'button' : undefined}
      tabIndex={canSpin && !spinning ? 0 : -1}
      onKeyDown={(e) => {
        if (canSpin && !spinning && (e.key === 'Enter' || e.key === ' ')) {
          e.preventDefault();
          handleWheelClick();
        }
      }}
      aria-label={`Prize wheel with ${count} participants. ${canSpin && !spinning ? 'Click or press Space to spin.' : ''}`}
    >
      <div className="wheel__pointer" aria-hidden="true" />
      <div
        className="wheel__disc"
        style={{
          transform: `rotate(${rotation}deg) translateZ(0)`,
          transition: spinning ? `transform ${SPIN_MS}ms cubic-bezier(0.16, 1, 0.3, 1)` : 'none',
        }}
      >
        <svg
          className="wheel__svg"
          viewBox="0 0 100 100"
          role="img"
          aria-label={`Prize wheel showing ${count} names`}
          direction="ltr"
          style={{
            direction: 'ltr',
            cursor: spinning ? 'wait' : canSpin ? 'pointer' : 'default',
          }}
        >
          <g direction="ltr" style={{ direction: 'ltr' }}>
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
                    fill={isWinner ? '#ffd166' : fills[index]}
                    stroke="#ffffff"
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
                      transform={`rotate(${mid} 50 50) translate(50 ${50 - LABEL_OUTER}) rotate(90)`}
                    >
                      {label}
                    </text>
                  )}
                </g>
              );
            })}
          </g>

          {/* Center Hub */}
          <g className={`wheel__hub ${canSpin && !spinning ? 'wheel__hub--active' : ''}`}>
            <circle
              cx="50"
              cy="50"
              r="8"
              fill="#ffffff"
              stroke={canSpin && !spinning ? '#503996' : '#e2e0ea'}
              strokeWidth="0.8"
              className="wheel__hub-circle"
            />
            <text
              x="50"
              y="50.8"
              fill={canSpin && !spinning ? '#503996' : '#8a82a5'}
              fontSize="3"
              fontWeight="800"
              letterSpacing="0.05em"
              textAnchor="middle"
              dominantBaseline="middle"
              className="wheel__hub-text"
            >
              {spinning ? '•••' : 'SPIN'}
            </text>
          </g>
        </svg>
      </div>
    </div>
  );

}

