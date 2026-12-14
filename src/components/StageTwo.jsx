import { useEffect, useRef, useState } from 'react';
import stageTwoDocuments from '../data/stage2-docs.js';
import repairTools from '../data/repair-tools.js';
import HelpGuide from './HelpGuide.jsx';
import {
  CleaningStep,
  DryingStep,
  FinalPhotoStep,
  InitialPhotoStep,
  DocumentCanvas,
  dryKinds,
  paperKinds,
} from './StageTwoSteps.jsx';
import './StageTwo.css';

const stageSteps = [
  { kind: 'initial', name: 'Фотофиксация', number: '1', stageIndex: 0 },
  { kind: 'cleaning', name: 'Очистка', number: '2', stageIndex: 1 },
  { kind: 'drying', name: 'Сушка', number: '3', stageIndex: 2 },
  { kind: 'final', name: 'Итоговый снимок', number: '4', stageIndex: 3 },
  { kind: 'results', name: 'Сравнение', number: '5', stageIndex: 4 },
];
const standardStepNames = stageSteps.filter((step) => step.kind !== 'results');
const dryStepNames = stageSteps.filter((step) => step.kind !== 'drying' && step.kind !== 'results');

function createSession(result) {
  const documentData = stageTwoDocuments.find((item) => item.id === result.document.id);
  const originalDamages = (documentData?.damages || []).map((damage) => ({
    ...damage,
    position: [...damage.position],
    status: 'active',
    source: 'base',
    secondary: false,
  }));
  const inheritedDamages = (result.documentState?.damages || []).map((damage) => ({
    ...damage,
    status: 'active',
    source: 'stage1',
    secondary: true,
  }));
  const requiredStrategy = result.document.id === 2 ? 'water' : result.document.id === 5 ? 'dry' : null;

  return {
    document: result.document,
    cleanImg: documentData?.cleanImg || null,
    damages: [...originalDamages, ...inheritedDamages],
    originalSnapshot: null,
    finalSnapshot: null,
    strategy: requiredStrategy,
    dried: false,
    mistakes: 0,
    correctActions: 0,
    nextDamageId: 1,
  };
}

function BeforeAfterSlider({ session }) {
  const [position, setPosition] = useState(50);
  const secondaryDamages = session.finalSnapshot.damages.filter((damage) => damage.secondary);

  return (
    <div className="before-after-slider">
      <img
        className="comparison-slider-image"
        src={session.originalSnapshot?.image || session.document.img}
        alt={`Исходное состояние: ${session.document.title}`}
      />
      <div className="comparison-after-layer" style={{ clipPath: `inset(0 ${100 - position}% 0 0)` }}>
        {secondaryDamages.length ? (
          <div className="result-document-preview">
            <DocumentCanvas document={session.document} damages={secondaryDamages} image={session.cleanImg} />
          </div>
        ) : (
          <img className="comparison-slider-image" src={session.cleanImg || session.finalSnapshot.image} alt={`После реставрации: ${session.document.title}`} />
        )}
      </div>
      <span className="comparison-slider-label before-label">До</span>
      <span className="comparison-slider-label after-label">После</span>
      <span className="comparison-slider-divider" style={{ left: `${position}%` }} aria-hidden="true"><span>↔</span></span>
      <input
        className="comparison-slider-control"
        type="range"
        min="0"
        max="100"
        value={position}
        aria-label={`Сравнить исходный документ и результат реставрации: ${session.document.title}`}
        onChange={(event) => setPosition(Number(event.target.value))}
      />
    </div>
  );
}

function ResultsStep({ sessions, onExit }) {
  const [activeResultIndex, setActiveResultIndex] = useState(0);
  const activeSession = sessions[activeResultIndex];

  return (
    <section className="stage2-results">
      <p className="eyebrow">Архив · этап 2 · итоговое сравнение</p>
      <h2>Итоги реставрации</h2>
      <p className="results-intro">Сравните исходное состояние каждого документа с результатом. Передвигайте разделитель на изображении.</p>
      <div className="results-document-carousel" aria-label="Сравнение документов">
        <div className="results-document-list" aria-live="polite">
          {activeSession && (
            <article className="result-item stage2-result-item" key={activeSession.document.id}>
              <div className="result-heading">
                <div>
                  <p className="card-kicker">Документ {activeResultIndex + 1} из {sessions.length}</p>
                  <h3>{activeSession.document.title}</h3>
                </div>
              </div>
              <BeforeAfterSlider session={activeSession} />
            </article>
          )}
        </div>
      </div>
      <div className="results-navigation">
        <button
          className="results-carousel-arrow"
          type="button"
          aria-label={activeResultIndex === 0 ? 'Показать следующий документ' : 'Показать предыдущий документ'}
          disabled={sessions.length < 2}
          onClick={() => setActiveResultIndex((index) => (index === 0 ? 1 : 0))}
        >
          {activeResultIndex === 0 ? 'Следующий документ →' : '← Предыдущий документ'}
        </button>
      </div>
      <div className="results-actions">
        <button className="archive-button" type="button" onClick={onExit}>Выйти</button>
      </div>
    </section>
  );
}

export default function StageTwo({ results, onBack, onExit }) {
  const [sessions, setSessions] = useState(() => results.map(createSession));
  const [activeDocument, setActiveDocument] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedTool, setSelectedTool] = useState(null);
  const [heldTool, setHeldTool] = useState(null);
  const lastHoveredDamageId = useRef(null);
  const session = sessions[activeDocument];
  const stepNames = session?.strategy === 'dry' ? dryStepNames : standardStepNames;
  const currentStep = stepNames[stepIndex];
  const finalPhotoStepIndex = stepNames.findIndex((step) => step.kind === 'final');
  const isResults = stepIndex >= stepNames.length;
  const progressStageIndex = isResults ? stageSteps.length - 1 : currentStep?.stageIndex || 0;
  const guideStepIndex = isResults ? stageSteps.length - 1 : progressStageIndex;
  const documentIsFailed = session?.mistakes >= 2;

  useEffect(() => {
    if (!heldTool) return undefined;
    const moveTool = (event) => setHeldTool((current) => current
      ? { ...current, x: event.clientX, y: event.clientY }
      : current);
    const releaseTool = () => setHeldTool(null);
    window.addEventListener('pointermove', moveTool);
    window.addEventListener('pointerup', releaseTool);
    window.addEventListener('pointercancel', releaseTool);
    return () => {
      window.removeEventListener('pointermove', moveTool);
      window.removeEventListener('pointerup', releaseTool);
      window.removeEventListener('pointercancel', releaseTool);
    };
  }, [heldTool?.toolId]);

  const updateSession = (updater) => {
    setSessions((current) => current.map((item, index) => (
      index === activeDocument ? updater(item) : item
    )));
  };

  const recordToolAction = (phase, toolId, damageId) => {
    const tool = repairTools.find((item) => item.id === toolId);
    const effect = tool?.effects[phase]
      || Object.entries(tool?.effects || {}).find(([effectPhase]) => effectPhase !== 'drying')?.[1];
    if (!effect) return;

    updateSession((current) => {
      const target = current.damages.find((damage) => damage.id === damageId);
      if (!target || target.status === 'removed') return current;
      if (effect.prepares === target.kind && target.status === 'active') {
        return {
          ...current,
          correctActions: current.correctActions + 1,
          damages: current.damages.map((damage) => damage.id === damageId
            ? { ...damage, status: 'softened', error: false }
            : damage),
        };
      }

      const matches = effect.removes?.includes(target.kind)
        && (!effect.requires || target.status === effect.requires);
      if (matches) {
        return {
          ...current,
          correctActions: current.correctActions + 1,
          damages: current.damages.map((damage) => damage.id === damageId
            ? { ...damage, status: 'removed', repaired: true, error: false }
            : damage),
        };
      }

      return {
        ...current,
        mistakes: current.mistakes + 1,
        damages: current.damages.map((damage) => damage.id === damageId
          ? { ...damage, error: true }
          : damage),
      };
    });
  };

  const applyCleaningTool = (toolId, damageId) => {
    const target = session?.damages.find((damage) => damage.id === damageId);
    const phase = target && dryKinds.includes(target.kind) ? 'dry' : 'paper';
    recordToolAction(phase, toolId, damageId);
    setSelectedTool(null);
  };

  const handleHeldToolPointerUp = (event) => {
    if (!heldTool) return;
    const marker = window.document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-damage-id]');
    const damageId = marker?.dataset.damageId;
    if (damageId && lastHoveredDamageId.current !== damageId) {
      applyCleaningTool(heldTool.toolId, damageId);
    }
    lastHoveredDamageId.current = null;
  };

  const selectTool = (toolId) => setSelectedTool((current) => current === toolId ? null : toolId);
  const startHoldingTool = (toolId, event) => {
    lastHoveredDamageId.current = null;
    setHeldTool({ toolId, x: event.clientX, y: event.clientY });
  };

  const captureOriginal = () => updateSession((current) => ({
    ...current,
    originalSnapshot: {
      image: current.document.img,
      damages: current.damages.filter((damage) => damage.status !== 'removed').map((damage) => ({ ...damage })),
    },
  }));

  const captureFinal = () => updateSession((current) => ({
    ...current,
      finalSnapshot: {
        image: current.document.id === 5 ? current.cleanImg : current.document.img,
        damages: current.damages.map((damage) => ({ ...damage })),
    },
  }));

  const markDried = () => updateSession((current) => ({
    ...current,
    dried: true,
    correctActions: current.correctActions + 1,
  }));

  const damageFromDrying = () => updateSession((current) => ({
    ...current,
    mistakes: current.mistakes + 1,
  }));

  const paperDefects = session?.damages.filter((damage) => paperKinds.includes(damage.kind) && !damage.secondary) || [];
  const activePaperDefects = paperDefects.filter((damage) => damage.status !== 'removed');
  const canSkipGlueWithDryPlan = session?.strategy === 'dry' && activePaperDefects.every((damage) => damage.kind === 'glue');
  const dryDefects = session?.damages.filter((damage) => dryKinds.includes(damage.kind) && !damage.secondary) || [];
  const canContinue = session && {
    initial: Boolean(session.originalSnapshot),
    cleaning: dryDefects.every((damage) => damage.status === 'removed')
      && (activePaperDefects.length === 0 || canSkipGlueWithDryPlan),
    drying: session.dried,
    final: Boolean(session.finalSnapshot),
  }[currentStep?.kind];

  const advanceStep = () => {
    setSelectedTool(null);
    if (stepIndex === finalPhotoStepIndex) {
        if (activeDocument < sessions.length - 1) {
          setActiveDocument((current) => current + 1);
          setStepIndex(0);
        } else {
          setStepIndex(stepNames.length);
      }
      return;
    }
    setStepIndex((current) => current + 1);
  };

  const retryDocument = () => {
    setSessions((current) => current.map((item, index) => (
      index === activeDocument ? (() => {
        const restarted = createSession(results[index]);

        if (currentStep?.kind === 'cleaning') {
          return {
            ...restarted,
            originalSnapshot: item.originalSnapshot,
          };
        }

        if (currentStep?.kind === 'drying') {
          return {
            ...item,
            dried: false,
            mistakes: 0,
          };
        }

        return restarted;
      })() : item
    )));
    setSelectedTool(null);
    setHeldTool(null);
    lastHoveredDamageId.current = null;
  };

  if (!session && !isResults) {
    return (
      <main className="page-shell stage-two-shell">
        <HelpGuide stage="restoration" stepIndex={0} />
      </main>
    );
  }

  const progressPercent = Math.round((progressStageIndex / (stageSteps.length - 1)) * 100);

  return (
    <main className="page-shell stage-two-shell" onContextMenu={(event) => event.preventDefault()} onPointerUp={handleHeldToolPointerUp}>
      <header className={`stage2-header ${stepIndex === 0 ? 'is-first-step' : ''}`}>
        <div className="stage2-progress" aria-label={`Выполнено ${progressPercent}%`}>
          <span style={{ width: `${progressPercent}%` }} />
        </div>
        <ol
          className="stage2-stepper"
          aria-label="Шаги реставрации"
          style={{ gridTemplateColumns: `repeat(${stageSteps.length}, minmax(0, 1fr))` }}
        >
          {stageSteps.map(({ name, number }, index) => (
            <li className={`${index === progressStageIndex ? 'is-current' : ''} ${index < progressStageIndex ? 'is-complete' : ''}`} key={name}>
              <span>{index < progressStageIndex ? '✓' : number}</span>
              <small>{name}</small>
            </li>
          ))}
        </ol>
      </header>

      {isResults ? (
      <ResultsStep sessions={sessions} onExit={onExit} />
      ) : (
        <>
          {stepIndex === 0 && <InitialPhotoStep session={session} onCapture={captureOriginal} />}
          {currentStep?.kind === 'cleaning' && <CleaningStep session={session} selectedTool={selectedTool} heldToolId={heldTool?.toolId} isToolHeld={Boolean(heldTool)} onHeldDamageHover={(damageId) => { lastHoveredDamageId.current = damageId; }} onSelectTool={selectTool} onToolPointerDown={startHoldingTool} onApplyTool={applyCleaningTool} />}
          {currentStep?.kind === 'drying' && <DryingStep onWrongTool={damageFromDrying} onDryComplete={markDried} />}
          {stepIndex === finalPhotoStepIndex && <FinalPhotoStep session={session} onCapture={captureFinal} />}
          
          {!isResults && (
            <footer className={`stage2-action-bar ${stepIndex === 0 ? 'first-step-action-bar' : ''} ${currentStep?.kind === 'drying' && session.dried ? 'is-drying-complete' : ''}`}>
              <span>Этап {stepNames[stepIndex].number} из 05 · документ {activeDocument + 1} из {sessions.length}</span>
              <button className="archive-button" type="button" disabled={!canContinue || documentIsFailed} onClick={advanceStep}>
                {stepIndex === finalPhotoStepIndex
                  ? activeDocument < sessions.length - 1 ? 'К следующему документу' : 'К итоговому сравнению'
                  : 'Продолжить'} <span aria-hidden="true">→</span>
              </button>
            </footer>
          )}
        </>
      )}
      <HelpGuide stage="restoration" stepIndex={guideStepIndex} stepNumber={stepNames[stepIndex]?.number} isComplete={isResults} />
      {heldTool && (() => {
        const tool = repairTools.find((item) => item.id === heldTool.toolId);
        if (!tool) return null;
        return (
          <span className="held-tool-cursor" aria-hidden="true" style={{ left: heldTool.x, top: heldTool.y }}>
            {tool.icon ? <img src={tool.icon} alt="" /> : tool.symbol}
          </span>
        );
      })()}
      {documentIsFailed && (
        <div className="restoration-failure-backdrop">
          <section className="restoration-failure-dialog" role="dialog" aria-modal="true" aria-labelledby="restoration-failure-title">
            <p className="eyebrow">Документ повреждён</p>
            <h2 id="restoration-failure-title">Вы испортили документ</h2>
            <p>Вы допустили две ошибки. Попробуйте заново — исправления текущего документа будут сброшены.</p>
            <button className="archive-button" type="button" onClick={retryDocument}>Попробовать заново</button>
          </section>
        </div>
      )}
    </main>
  );
}
