import { useCallback, useEffect, useState } from 'react';
import Button from './form/Button';
import SpinWheel from './SpinWheel';
import { useLanguage } from '../i18n/LanguageContext';
import { usePrizeDrawStore } from '../store/prizeDraw.store';

/**
 * The gameshow half of the dashboard: spin the wheel, reveal the winner,
 * and keep the running list of who has been drawn.
 *
 * Every result comes from the server before the wheel moves — this component
 * never decides anything, it only reveals.
 */
export default function DrawPanel({ drawId, draw, entryCount, wheelRevision }) {
  const { t } = useLanguage();
  const { drawWinner, resetWinners, fetchWheel, isDrawing } = usePrizeDrawStore();

  const [idleSegments, setIdleSegments] = useState([]);
  const [segments, setSegments] = useState([]);
  const [winnerIndex, setWinnerIndex] = useState(null);
  const [spinToken, setSpinToken] = useState(0);
  const [revealed, setRevealed] = useState(null);
  const [pendingWinner, setPendingWinner] = useState(null);
  const [spinError, setSpinError] = useState(null);
  const [confirmingReset, setConfirmingReset] = useState(false);

  const winners = draw?.winners || [];
  const winnerCount = draw?.winnerCount || 1;
  const isComplete = winners.length >= winnerCount;
  const isSpinning = spinToken > 0 && pendingWinner !== null;

  // The server records the winner before the wheel starts moving, so while it
  // is still spinning the newest name is held back — otherwise the result
  // would be readable in the list below before the reveal.
  const shownWinners = isSpinning ? winners.slice(0, -1) : winners;

  // A spin's own segment list wins while its result is on screen, so the gold
  // highlight survives; otherwise show the current pool.
  const wheelSegments = segments.length
    ? segments
    : idleSegments.length
      ? idleSegments
      : [{ name: t('draw.placeholderSegment'), employeeId: '' }];

  // Populate the wheel with the real pool before anything is spun, so it shows
  // who is actually in the draw rather than an empty placeholder.
  const loadWheel = useCallback(() => {
    if (!drawId) return;
    fetchWheel(drawId)
      .then((data) => setIdleSegments(Array.isArray(data?.segments) ? data.segments : []))
      .catch(() => setIdleSegments([]));
  }, [drawId, fetchWheel]);

  useEffect(() => {
    loadWheel();
  }, [loadWheel, wheelRevision]);



  const handleSpin = async () => {
    setSpinError(null);
    setRevealed(null);
    try {
      const result = await drawWinner(drawId);
      setSegments(result.segments);
      setWinnerIndex(result.winnerIndex);
      setPendingWinner(result.winner);
      setSpinToken((token) => token + 1);
    } catch (error) {
      setSpinError(error.message);
    }
  };

  const handleSettled = () => {
    setRevealed(pendingWinner);
    setPendingWinner(null);
  };

  const handleReset = async () => {
    setConfirmingReset(false);
    setSpinError(null);
    try {
      await resetWinners(drawId);
      setSegments([]);
      setWinnerIndex(null);
      setRevealed(null);
      setPendingWinner(null);
      setSpinToken(0);
      loadWheel();
    } catch (error) {
      setSpinError(error.message);
    }
  };

  return (
    <section className="draw-panel">
      <header className="draw-panel__head">
        <div>
          <h2 className="draw-panel__title">{t('draw.title')}</h2>
          <p className="draw-panel__meta">
            {isComplete && !isSpinning
              ? t('draw.completeMeta', { count: winnerCount })
              : t('draw.progressMeta', { done: shownWinners.length, total: winnerCount })}
          </p>
        </div>
        {shownWinners.length > 0 && (
          <Button variant="ghost" onClick={() => setConfirmingReset(true)} disabled={isDrawing || isSpinning}>
            {t('draw.reset')}
          </Button>
        )}
      </header>

      {spinError && <div className="form-alert" role="alert">{spinError}</div>}

      <div className="draw-panel__stage">
        <SpinWheel
          segments={wheelSegments}
          winnerIndex={winnerIndex}
          spinToken={spinToken}
          onSettled={handleSettled}
        />

        <div className="draw-panel__side">
          {revealed ? (
            <div className="winner-card" role="status">
              <span className="winner-card__label">{t('draw.winnerLabel')}</span>
              <span className="winner-card__name" dir="auto">{revealed.name}</span>
              {revealed.employeeId && (
                <span className="winner-card__id">{revealed.employeeId}</span>
              )}
              <span className="confetti" aria-hidden="true">
                {Array.from({ length: 14 }).map((_, index) => (
                  <i key={index} style={{ '--i': index }} />
                ))}
              </span>
            </div>
          ) : (
            <p className="draw-panel__hint">
              {isSpinning
                ? t('draw.spinningHint')
                : isComplete
                  ? t('draw.lockedHint')
                  : t('draw.idleHint', { count: entryCount })}
            </p>
          )}

          <Button
            onClick={handleSpin}
            disabled={isDrawing || isSpinning || isComplete || entryCount === 0}
          >
            {isSpinning
              ? t('draw.spinning')
              : shownWinners.length === 0
                ? t('draw.spin')
                : t('draw.spinNext', { number: shownWinners.length + 1, total: winnerCount })}
          </Button>

          <div className="draw-panel__winners">
            <h3 className="draw-panel__winners-title">
              {t('draw.winnersTitle')}
              <span className="draw-panel__winners-count">
                {shownWinners.length}/{winnerCount}
              </span>
            </h3>

            {shownWinners.length === 0 ? (
              <p className="draw-panel__winners-empty">{t('draw.winnersEmpty')}</p>
            ) : (
              <ol className="winner-list">
                {shownWinners.map((winner, index) => (
                  <li key={winner.entryId} className="winner-list__item">
                    <span className="winner-list__rank">{index + 1}</span>
                    <span className="winner-list__name" dir="auto">{winner.name}</span>
                    {winner.employeeId && (
                      <span className="winner-list__id">{winner.employeeId}</span>
                    )}
                    <span className="winner-list__time">
                      {new Date(winner.drawnAt).toLocaleTimeString()}
                    </span>
                  </li>
                ))}
              </ol>
            )}
          </div>
        </div>
      </div>

      {confirmingReset && (
        <div className="modal" role="dialog" aria-modal="true" aria-labelledby="reset-title">
          <div className="modal__panel">
            <h3 className="modal__title" id="reset-title">{t('draw.resetConfirmTitle')}</h3>
            <p className="modal__body">
              {t('draw.resetConfirmBody', { count: shownWinners.length })}
            </p>
            <div className="modal__actions">
              <Button variant="ghost" onClick={() => setConfirmingReset(false)}>
                {t('draw.resetCancel')}
              </Button>
              <Button variant="danger-ghost" onClick={handleReset}>
                {t('draw.resetConfirm')}
              </Button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
