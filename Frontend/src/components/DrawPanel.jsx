import { useCallback, useEffect, useState } from 'react';
import Button from './form/Button';
import SpinWheel from './SpinWheel';
import { useLanguage } from '../i18n/LanguageContext';
import { usePrizeDrawStore } from '../store/prizeDraw.store';
import { playWinnerCelebration } from '../utils/wheelAudio';

/**
 * The gameshow half of the dashboard: spin the wheel, reveal the winner,
 * and keep the running list of who has been drawn.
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
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showFullscreenWinners, setShowFullscreenWinners] = useState(false);

  const [isMuted, setIsMuted] = useState(() => {
    try {
      return localStorage.getItem('iscore_wheel_muted') === 'true';
    } catch {
      return false;
    }
  });

  const toggleMute = () => {
    setIsMuted((prev) => {
      const next = !prev;
      try {
        localStorage.setItem('iscore_wheel_muted', String(next));
      } catch {
        // storage fallback
      }
      return next;
    });
  };

  const winners = draw?.winners || [];
  const winnerCount = draw?.winnerCount || 1;
  const isComplete = winners.length >= winnerCount;
  const isSpinning = spinToken > 0 && !revealed;
  const canSpin = !isDrawing && !isSpinning && !isComplete && entryCount > 0;

  const shownWinners = isSpinning ? winners.slice(0, -1) : winners;

  const wheelSegments = segments.length
    ? segments
    : idleSegments.length
      ? idleSegments
      : [{ name: t('draw.placeholderSegment'), employeeId: '' }];

  const loadWheel = useCallback(() => {
    if (!drawId) return;
    fetchWheel(drawId)
      .then((data) => setIdleSegments(Array.isArray(data?.segments) ? data.segments : []))
      .catch(() => setIdleSegments([]));
  }, [drawId, fetchWheel]);

  useEffect(() => {
    loadWheel();
  }, [loadWheel, wheelRevision]);

  const handleSpin = useCallback(async () => {
    if (!canSpin) return;
    setSpinError(null);
    setRevealed(null);
    setPendingWinner(null);
    setWinnerIndex(null);

    // Start spin animation and audio ticks instantly on user click!
    setSpinToken((token) => token + 1);

    try {
      const result = await drawWinner(drawId);
      setSegments(result.segments);
      setWinnerIndex(result.winnerIndex);
      setPendingWinner(result.winner);
    } catch (error) {
      setSpinError(error.message);
      setSpinToken(0);
      setWinnerIndex(null);
      setPendingWinner(null);
    }
  }, [canSpin, drawId, drawWinner]);

  const handleSettled = () => {
    if (pendingWinner) {
      setRevealed(pendingWinner);
    } else if (draw?.winners?.length > 0) {
      setRevealed(draw.winners[draw.winners.length - 1]);
    }
    playWinnerCelebration(isMuted);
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

  // Keyboard shortcut listeners (Space/Enter to spin, Escape to exit fullscreen, M to mute, F to fullscreen)
  useEffect(() => {
    const handleKeyDown = (e) => {
      if (['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

      if (e.key === ' ' || e.key === 'Enter') {
        if (canSpin) {
          e.preventDefault();
          handleSpin();
        }
      } else if (e.key === 'Escape' && isFullscreen) {
        setIsFullscreen(false);
      } else if (e.key === 'f' || e.key === 'F') {
        setIsFullscreen((prev) => !prev);
      } else if (e.key === 'm' || e.key === 'M') {
        toggleMute();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [canSpin, handleSpin, isFullscreen]);

  // Lock body scroll when in fullscreen presentation mode
  useEffect(() => {
    if (isFullscreen) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = '';
    }
    return () => {
      document.body.style.overflow = '';
    };
  }, [isFullscreen]);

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
        <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap', alignItems: 'center' }}>
          <Button
            variant="ghost"
            onClick={toggleMute}
            style={{ fontSize: '0.85rem' }}
            aria-label={isMuted ? t('draw.soundMuted') : t('draw.soundOn')}
          >
            {isMuted ? '🔇 ' + t('draw.soundMuted') : '🔊 ' + t('draw.soundOn')}
          </Button>
          <Button
            variant="secondary"
            onClick={() => setIsFullscreen(true)}
            style={{ fontSize: '0.85rem' }}
          >
            ⛶ {t('draw.fullscreen')}
          </Button>
          {shownWinners.length > 0 && (
            <Button
              variant="ghost"
              onClick={() => setConfirmingReset(true)}
              disabled={isDrawing || isSpinning}
            >
              {t('draw.reset')}
            </Button>
          )}
        </div>
      </header>

      {spinError && <div className="form-alert" role="alert">{spinError}</div>}

      <div className="draw-panel__stage">
        <SpinWheel
          segments={wheelSegments}
          winnerIndex={winnerIndex}
          spinToken={spinToken}
          onSettled={handleSettled}
          onSpinClick={handleSpin}
          canSpin={canSpin}
          isMuted={isMuted}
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
            disabled={!canSpin}
            style={{ minHeight: '44px' }}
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

      {/* Fullscreen Presentation Mode Overlay */}
      {isFullscreen && (
        <div className="fullscreen-stage" role="dialog" aria-modal="true">
          {/* Top Floating Bar */}
          <header className="fullscreen-stage__header">
            <div className="fullscreen-stage__title-group">
              <h1 className="fullscreen-stage__title">{draw?.title || t('draw.title')}</h1>
              {draw?.prizeDetails && (
                <p className="fullscreen-stage__prize">🎁 {draw.prizeDetails}</p>
              )}
            </div>
            <div className="fullscreen-stage__controls">
              <span className="fullscreen-stage__badge">
                🏆 {shownWinners.length} / {winnerCount} {t('draw.winnersTitle')}
              </span>
              <button
                type="button"
                className="fullscreen-stage__btn"
                onClick={toggleMute}
                title={isMuted ? t('draw.soundMuted') : t('draw.soundOn')}
              >
                {isMuted ? '🔇' : '🔊'}
              </button>
              <button
                type="button"
                className="fullscreen-stage__btn"
                onClick={() => setShowFullscreenWinners((v) => !v)}
                title={t('draw.winnersTitle')}
              >
                📋
              </button>
              <button
                type="button"
                className="fullscreen-stage__btn fullscreen-stage__btn--close"
                onClick={() => setIsFullscreen(false)}
                title={t('draw.exitFullscreen')}
              >
                ✕
              </button>
            </div>
          </header>

          {/* Central Stage: Huge Wheel & Winner Pop */}
          <main className="fullscreen-stage__body">
            <div className="fullscreen-stage__wheel-container">
              <SpinWheel
                segments={wheelSegments}
                winnerIndex={winnerIndex}
                spinToken={spinToken}
                onSettled={handleSettled}
                onSpinClick={handleSpin}
                canSpin={canSpin}
                isMuted={isMuted}
              />
            </div>

            {/* Winner Announcement Popup in Fullscreen */}
            {revealed && (
              <div className="fullscreen-winner-overlay" onClick={() => setRevealed(null)}>
                <div className="fullscreen-winner-card" onClick={(e) => e.stopPropagation()}>
                  <span className="fullscreen-winner-card__crown">👑</span>
                  <span className="fullscreen-winner-card__label">{t('draw.winnerLabel')}</span>
                  <h2 className="fullscreen-winner-card__name" dir="auto">{revealed.name}</h2>
                  {revealed.employeeId && (
                    <span className="fullscreen-winner-card__id">ID: {revealed.employeeId}</span>
                  )}
                  <span className="confetti" aria-hidden="true">
                    {Array.from({ length: 24 }).map((_, index) => (
                      <i key={index} style={{ '--i': index }} />
                    ))}
                  </span>
                  <Button
                    variant="primary"
                    onClick={() => setRevealed(null)}
                    style={{ marginBlockStart: '1rem', minWidth: '120px' }}
                  >
                    OK
                  </Button>
                </div>
              </div>
            )}
          </main>

          {/* Bottom Floating Action Bar */}
          <footer className="fullscreen-stage__footer">
            <div className="fullscreen-stage__action-bar">
              <Button
                variant="primary"
                onClick={handleSpin}
                disabled={!canSpin}
                style={{
                  fontSize: '1.25rem',
                  padding: '0.8rem 2.4rem',
                  borderRadius: '30px',
                  boxShadow: '0 8px 24px rgba(80, 57, 150, 0.4)',
                }}
              >
                {isSpinning
                  ? '🎲 ' + t('draw.spinning')
                  : shownWinners.length === 0
                    ? '🎯 ' + t('draw.spin')
                    : '🎯 ' + t('draw.spinNext', { number: shownWinners.length + 1, total: winnerCount })}
              </Button>
              <p className="fullscreen-stage__hint">
                {canSpin ? t('draw.pressSpaceToSpin') : isComplete ? t('draw.lockedHint') : ''}
              </p>
            </div>
          </footer>

          {/* Slide-out Winners Drawer in Fullscreen */}
          {showFullscreenWinners && (
            <aside className="fullscreen-drawer">
              <div className="fullscreen-drawer__header">
                <h3>{t('draw.winnersTitle')} ({shownWinners.length}/{winnerCount})</h3>
                <button
                  type="button"
                  className="fullscreen-stage__btn"
                  onClick={() => setShowFullscreenWinners(false)}
                >
                  ✕
                </button>
              </div>
              <div className="fullscreen-drawer__content">
                {shownWinners.length === 0 ? (
                  <p>{t('draw.winnersEmpty')}</p>
                ) : (
                  <ol className="winner-list">
                    {shownWinners.map((winner, index) => (
                      <li key={winner.entryId} className="winner-list__item">
                        <span className="winner-list__rank">{index + 1}</span>
                        <span className="winner-list__name" dir="auto">{winner.name}</span>
                        {winner.employeeId && (
                          <span className="winner-list__id">{winner.employeeId}</span>
                        )}
                      </li>
                    ))}
                  </ol>
                )}
              </div>
            </aside>
          )}
        </div>
      )}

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

