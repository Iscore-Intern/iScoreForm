import { useEffect, useRef, useState } from 'react';

// A4 portrait less 12mm margins and card padding.
const PRINT_CHART_WIDTH = 640;

/**
 * Owns the chart's pixel width instead of leaning on recharts'
 * ResponsiveContainer. ResponsiveContainer measures via ResizeObserver, whose
 * callback lands a frame later — print changes layout synchronously and the
 * browser snapshots right after `beforeprint` returns, so a ResponsiveContainer
 * chart prints at the stale screen width, or at width 0.
 *
 * Screen: measure our own wrapper with ResizeObserver. Print: a fixed width,
 * since the page is a known A4 size at that point.
 */
export default function ChartFrame({ height, isPrinting, children }) {
  const containerRef = useRef(null);
  const [screenWidth, setScreenWidth] = useState(0);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return undefined;
    const observer = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (entry) setScreenWidth(entry.contentRect.width);
    });
    observer.observe(el);
    setScreenWidth(el.getBoundingClientRect().width);
    return () => observer.disconnect();
  }, []);

  const width = isPrinting ? PRINT_CHART_WIDTH : screenWidth;

  return (
    <div ref={containerRef} style={{ width: '100%' }}>
      {width > 0 ? children(width, height) : null}
    </div>
  );
}
