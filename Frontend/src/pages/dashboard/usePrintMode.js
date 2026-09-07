import { useCallback, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

/**
 * Print support for the dashboard: tracks whether the page is mid-print so
 * charts can size themselves for A4 instead of the screen, and renames the
 * document while printing so Chrome's Save-as-PDF filename defaults sensibly.
 *
 * The state change is wrapped in flushSync, both from the beforeprint/afterprint
 * listeners and from the returned triggerPrint — a plain setState inside a
 * beforeprint handler is not guaranteed to commit before the browser snapshots
 * the page, and window.print() itself blocks until the dialog is dismissed.
 */
export default function usePrintMode(title) {
  const [isPrinting, setIsPrinting] = useState(false);
  const originalTitle = useRef(document.title);

  const enterPrintMode = useCallback(() => {
    flushSync(() => setIsPrinting(true));
    if (title) {
      const date = new Date().toISOString().slice(0, 10);
      document.title = `iScore_${title}_Dashboard_${date}`;
    }
  }, [title]);

  const exitPrintMode = useCallback(() => {
    flushSync(() => setIsPrinting(false));
    document.title = originalTitle.current;
  }, []);

  useEffect(() => {
    window.addEventListener('beforeprint', enterPrintMode);
    window.addEventListener('afterprint', exitPrintMode);
    return () => {
      window.removeEventListener('beforeprint', enterPrintMode);
      window.removeEventListener('afterprint', exitPrintMode);
    };
  }, [enterPrintMode, exitPrintMode]);

  const triggerPrint = useCallback(() => {
    enterPrintMode();
    window.print();
    exitPrintMode();
  }, [enterPrintMode, exitPrintMode]);

  return [isPrinting, triggerPrint];
}
