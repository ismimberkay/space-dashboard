import { useRef, useState } from "react";
import { GlassButton } from "@/components/liquid-glass/glass-button";
import { tutorialSteps, tutorialSummary } from "@/content/tutorial";

export function TutorialDialog() {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const step = tutorialSteps[stepIndex];

  if (!step) {
    return null;
  }

  const openDialog = () => {
    setStepIndex(0);
    dialogRef.current?.showModal();
  };

  const closeDialog = () => {
    dialogRef.current?.close();
    triggerRef.current?.focus();
  };

  const goPrevious = () => {
    setStepIndex(current => Math.max(0, current - 1));
  };

  const goNext = () => {
    if (stepIndex >= tutorialSteps.length - 1) {
      closeDialog();
      return;
    }

    setStepIndex(current => Math.min(tutorialSteps.length - 1, current + 1));
  };

  const progress = ((stepIndex + 1) / tutorialSteps.length) * 100;
  const isFirst = stepIndex === 0;
  const isLast = stepIndex === tutorialSteps.length - 1;

  return (
    <>
      <GlassButton ref={triggerRef} size="sm" className="tutorial-trigger" onClick={openDialog}>
        Kullanım rehberi
      </GlassButton>

      <dialog
        ref={dialogRef}
        className="glass-lite-dialog tutorial-dialog"
        aria-labelledby="tutorial-title"
        aria-describedby="tutorial-description"
        onClose={() => {
          setStepIndex(0);
          triggerRef.current?.focus();
        }}
        onClick={event => {
          if (event.target === event.currentTarget) {
            closeDialog();
          }
        }}
      >
        <div className="tutorial-frame">
          <header className="tutorial-header">
            <div className="min-w-0">
              <p className="eyebrow">Başlangıç rehberi</p>
              <h2 id="tutorial-title" className="m-0 text-lg font-semibold">
                Space Dashboard nasıl kullanılır?
              </h2>
              <p id="tutorial-description" className="mt-1 text-sm">
                {tutorialSummary}
              </p>
            </div>
            <button type="button" className="glass-lite-button" onClick={closeDialog}>
              Kapat
            </button>
          </header>

          <div className="tutorial-layout">
            <nav className="tutorial-nav" aria-label="Kullanım rehberi adımları">
              {tutorialSteps.map((item, index) => (
                <button
                  key={item.id}
                  type="button"
                  className={index === stepIndex ? "tutorial-nav-item active" : "tutorial-nav-item"}
                  aria-current={index === stepIndex ? "step" : undefined}
                  onClick={() => setStepIndex(index)}
                >
                  <span>{index + 1}</span>
                  {item.shortTitle}
                </button>
              ))}
            </nav>

            <section className="tutorial-content" aria-live="polite">
              <div className="tutorial-progress-row">
                <span className="mono text-xs">
                  Adım {stepIndex + 1} / {tutorialSteps.length}
                </span>
                <div
                  className="tutorial-progress"
                  role="progressbar"
                  aria-label="Rehber ilerlemesi"
                  aria-valuemin={1}
                  aria-valuemax={tutorialSteps.length}
                  aria-valuenow={stepIndex + 1}
                >
                  <span style={{ width: `${progress}%` }} />
                </div>
              </div>

              <p className="eyebrow">{step.shortTitle}</p>
              <h3>{step.title}</h3>
              <p className="tutorial-purpose">{step.purpose}</p>

              <ol className="tutorial-actions">
                {step.actions.map(action => (
                  <li key={action}>{action}</li>
                ))}
              </ol>

              <div className="tutorial-result">
                <strong>Beklenen sonuç</strong>
                <p>{step.expected}</p>
              </div>

              {step.tip && (
                <div className="tutorial-callout tip">
                  <strong>İpucu</strong>
                  <p>{step.tip}</p>
                </div>
              )}

              {step.warning && (
                <div className="tutorial-callout warning">
                  <strong>Dikkat</strong>
                  <p>{step.warning}</p>
                </div>
              )}

              <footer className="tutorial-footer">
                <button type="button" className="glass-lite-button" onClick={goPrevious} disabled={isFirst}>
                  Önceki adım
                </button>
                <button type="button" className="glass-lite-button tutorial-primary" onClick={goNext}>
                  {isLast ? "Rehberi tamamla" : "Sonraki adım"}
                </button>
              </footer>
            </section>
          </div>
        </div>
      </dialog>
    </>
  );
}
