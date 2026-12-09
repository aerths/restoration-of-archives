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

const standardStepNames = [
  { name: 'Фотофиксация', number: '01' },
  { name: 'Очистка и восстановление', number: '02–03' },
  { name: 'Сушка', number: '04' },
  { name: 'Итоговый снимок', number: '05' },
  // { name: 'Сравнение и оценка', number: '06' },
];
const dryStepNames = [
  { name: 'Фотофиксация', number: '01' },
  { name: 'Очистка и восстановление', number: '02–03' },
  { name: 'Итоговый снимок', number: '05' },
  // { name: 'Сравнение и оценка', number: '06' },
];

const severityFactors = { массовый: 1, ценный: 1.2, ОЦД: 1.5 };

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

function getTextReadability(session) {
  const textDamages = session.damages.filter((damage) => !damage.secondary && damage.affectsText);
  const removedCount = textDamages.filter((damage) => damage.status === 'removed').length;
  const basePercent = textDamages.length ? (removedCount / textDamages.length) * 100 : 100;
  const secondaryCount = session.damages.filter((damage) => damage.secondary).length;
  return Math.max(0, Math.min(100, Math.round(basePercent - secondaryCount * 4)));
}

function getSessionScore(session) {
  const textDamages = session.damages.filter((damage) => !damage.secondary && damage.affectsText);
  const removedText = textDamages.filter((damage) => damage.status === 'removed').length;
  const secondaryCount = session.damages.filter((damage) => damage.secondary).length;
  const remainingPaper = session.damages.filter((damage) => (
    !damage.secondary && paperKinds.includes(damage.kind) && damage.status !== 'removed'
  )).length;
  const readability = getTextReadability(session);
  const actionCount = session.correctActions + session.mistakes;
  const actionAccuracy = actionCount ? (session.correctActions / actionCount) * 100 : 100;
  const paperStrength = Math.max(0, Math.min(100, Math.round(actionAccuracy - session.mistakes * 4 - remainingPaper * 8 - secondaryCount * 2)));
  const secondarySafety = Math.max(0, 100 - secondaryCount * 12);
  const strategyBonus = session.document.category === 'ОЦД' && session.strategy === 'dry' ? 15 : 0;
  const rawScore = Math.max(0, readability + paperStrength + secondarySafety + strategyBonus);
  const factor = severityFactors[session.document.category] || 1;

  return {
    readability,
    paperStrength,
    secondarySafety,
    secondaryCount,
    strategyBonus,
    factor,
    score: Math.round(rawScore * factor),
    removedText,
    totalText: textDamages.length,
  };
}

function ResultsStep({ sessions, onNewTask, onExit }) {
  const [activeResultIndex, setActiveResultIndex] = useState(0);
  const scoredSessions = sessions.map((session) => ({ session, score: getSessionScore(session) }));
  const totalScore = scoredSessions.reduce((total, item) => total + item.score.score, 0);
  const activeResult = scoredSessions[activeResultIndex];

  return (
    <section className="stage2-results">
      <p className="eyebrow">Этап 2 · завершён</p>
      <h2>Реставрация завершена</h2>
      <div className="overall-score-card">
        <div>
          <span>Итоговый балл</span>
          <strong>{totalScore}</strong>
        </div>
        <div className="score-seal" aria-hidden="true">АРХИВ<br />СОХРАНЁН</div>
      </div>
      <div className="results-document-carousel" aria-label="Сравнение документов">
        <div className="results-document-list" aria-live="polite">
          {activeResult && (() => {
            const { session, score } = activeResult;
            return (
          <article className="result-item stage2-result-item" key={session.document.id}>
            <div className="result-heading">
              <div>
                <p className="card-kicker">{session.document.category} · коэффициент {score.factor.toFixed(1)}</p>
                <h3>{session.document.title}</h3>
              </div>
              <strong className="document-score">{score.score} баллов</strong>
            </div>
            <div className="result-comparison-mini">
              <figure>
                <img src={session.originalSnapshot?.image || session.document.img} alt="Исходный снимок" />
              </figure>
              <figure>
                {session.damages.some((damage) => damage.secondary) ? (
                  <div className="result-document-preview">
                    <DocumentCanvas
                      document={session.document}
                      damages={session.damages.filter((damage) => damage.secondary)}
                      image={session.cleanImg}
                    />
                  </div>
                ) : (
                  <img src={session.cleanImg} alt="Документ хорошего качества после реставрации" />
                )}
              </figure>
            </div>
          </article>
            );
          })()}
        </div>
        <button
          className="results-carousel-arrow"
          type="button"
          aria-label={activeResultIndex === 0 ? 'Показать следующий документ' : 'Показать предыдущий документ'}
          disabled={scoredSessions.length < 2}
          onClick={() => setActiveResultIndex((index) => (index === 0 ? 1 : 0))}
        >
          {activeResultIndex === 0 ? '→' : '←'}
        </button>
      </div>
      <div className="results-actions">
        <button className="archive-button" type="button" onClick={onNewTask}>Начать новое задание</button>
        <button className="archive-button" type="button" onClick={onExit}>Выйти</button>
      </div>
    </section>
  );
}

export default function StageTwo({ results, onBack, onNewTask, onExit }) {
  const [sessions, setSessions] = useState(() => results.map(createSession));
  const [activeDocument, setActiveDocument] = useState(0);
  const [stepIndex, setStepIndex] = useState(0);
  const [selectedTool, setSelectedTool] = useState(null);
  const [heldTool, setHeldTool] = useState(null);
  const lastHoveredDamageId = useRef(null);
  const session = sessions[activeDocument];
  const stepNames = session?.strategy === 'dry' ? dryStepNames : standardStepNames;
  const finalPhotoStepIndex = session?.strategy === 'dry' ? 2 : 3;
  const isResults = stepIndex >= stepNames.length;
  const guideStepIndex = isResults ? 4 : session?.strategy === 'dry' && stepIndex === 2 ? 3 : stepIndex;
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
  const canContinue = session && [
    Boolean(session.originalSnapshot),
    dryDefects.every((damage) => damage.status === 'removed')
      && (activePaperDefects.length === 0 || canSkipGlueWithDryPlan),
    ...(session.strategy === 'dry' ? [] : [session.dried]),
    Boolean(session.finalSnapshot),
  ][stepIndex];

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
      index === activeDocument ? createSession(results[index]) : item
    )));
    setSelectedTool(null);
    setHeldTool(null);
    lastHoveredDamageId.current = null;
  };

  if (!session && !isResults) {
    return (
      <main className="page-shell stage-two-shell">
        <button className="back-link" type="button" onClick={onExit}>← Вернуться к выбору</button>
        <HelpGuide stage="restoration" stepIndex={0} />
      </main>
    );
  }

  const progressOffsets = sessions.map((item) => (item.strategy === 'dry' ? dryStepNames : standardStepNames).length - 1);
  const progressTotal = progressOffsets.reduce((total, offset) => total + offset, 0);
  const completedPreviousSteps = progressOffsets.slice(0, activeDocument).reduce((total, offset) => total + offset, 0);
  const progressValue = isResults
    ? progressTotal
    : completedPreviousSteps + stepIndex;
  const progressPercent = Math.round((progressValue / progressTotal) * 100);

  return (
    <main className="page-shell stage-two-shell" onPointerUp={handleHeldToolPointerUp}>
      <header className={`stage2-header ${stepIndex === 0 ? 'is-first-step' : ''}`}>
        <button className="back-link" type="button" onClick={onExit}>← Вернуться к выбору</button>
        <div className="stage2-progress" aria-label={`Выполнено ${progressPercent}%`}>
          <span style={{ width: `${progressPercent}%` }} />
        </div>
        <ol
          className="stage2-stepper"
          aria-label="Шаги реставрации"
          style={{ gridTemplateColumns: `repeat(${stepNames.length}, minmax(0, 1fr))` }}
        >
          {stepNames.map(({ name, number }, index) => (
            <li className={`${index === stepIndex ? 'is-current' : ''} ${index < stepIndex ? 'is-complete' : ''}`} key={name}>
              <span className={number.includes('–') ? 'stage-number-range' : ''}>{number}</span>
              <small>{name}</small>
            </li>
          ))}
        </ol>
      </header>

      {isResults ? (
        <ResultsStep sessions={sessions} onNewTask={onNewTask} onExit={onExit} />
      ) : (
        <>
          {stepIndex === 0 && <InitialPhotoStep session={session} onCapture={captureOriginal} />}
          {stepIndex === 1 && <CleaningStep session={session} selectedTool={selectedTool} heldToolId={heldTool?.toolId} isToolHeld={Boolean(heldTool)} onHeldDamageHover={(damageId) => { lastHoveredDamageId.current = damageId; }} onSelectTool={selectTool} onToolPointerDown={startHoldingTool} onApplyTool={applyCleaningTool} />}
          {session.strategy !== 'dry' && stepIndex === 2 && <DryingStep onWrongTool={damageFromDrying} onDryComplete={markDried} />}
          {stepIndex === finalPhotoStepIndex && <FinalPhotoStep session={session} readability={getTextReadability(session)} onCapture={captureFinal} />}
          
          {!isResults && (
            <footer className={`stage2-action-bar ${stepIndex === 0 ? 'first-step-action-bar' : ''}`}>
              <span>Этап {stepNames[stepIndex].number} из 06 · документ {activeDocument + 1} из {sessions.length}</span>
              <button className="archive-button" type="button" disabled={!canContinue || documentIsFailed} onClick={advanceStep}>
                Продолжить <span aria-hidden="true">→</span>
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
