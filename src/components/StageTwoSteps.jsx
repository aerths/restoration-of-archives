import { useEffect, useState } from 'react';
import repairTools from '../data/repair-tools.js';
import restartImage from '../images/restartimg.jpg';
import filterPaperIcon from '../icons/filter_paper.svg';
import hairDryerIcon from '../icons/hair_draer.svg';
import electricIronIcon from '../icons/el_iron.svg';

const dryingToolIcons = {
  blotter: filterPaperIcon,
  dryer: hairDryerIcon,
  iron: electricIronIcon,
};

const dryKinds = ['dust', 'dirt', 'crust'];
const paperKinds = ['glue', 'thread', 'tear', 'loss'];
const damageExplanations = {
  dust: 'Поверхностная пыль осела на документе и требует сухой очистки.',
  dirt: 'Сухое загрязнение въелось в поверхность бумаги.',
  crust: 'Жёсткий нарост нужно осторожно снять подходящим инструментом.',
  glue: 'Засохший клей скрепил волокна бумаги и требует специальной обработки.',
  thread: 'Торчащую нитку нужно аккуратно удалить, не повредив лист.',
  tear: 'Разрыв нарушил целостность листа; края бумаги нужно укрепить.',
  loss: 'Утрачен фрагмент документа, поэтому участок нуждается в восполнении.',
  stain: 'Пятно изменило цвет бумаги и может затрагивать текст.',
  deformation: 'Деформация изменила форму листа из-за неправильных условий хранения.',
  fading: 'Выцветание снизило контраст текста и изображения.',
};

export function DefectMarker({ damage, onClick, onHover, onDrop, isExplanationOpen, onToggleExplanation, suppressExplanation = false }) {
  const [left, top] = damage.position || [50, 50];
  const isRemoved = damage.status === 'removed';
  const isFullyRepaired = Boolean(damage.repaired);

  return (
    <button
      className={`defect-marker defect-${damage.kind} ${damage.status !== 'removed' ? 'is-pulsing' : ''} ${damage.source === 'stage1' ? 'marker-stage1' : ''} ${damage.status === 'softened' ? 'is-softened' : ''} ${damage.error ? 'has-error' : ''} ${damage.repaired ? 'is-repaired' : ''}`}
      style={{ left: `${left}%`, top: `${top}%` }}
      type="button"
      data-damage-id={damage.id}
      aria-expanded={isExplanationOpen}
      aria-haspopup="true"
      aria-label={`${damage.name}${damage.status === 'softened' ? ', размочен' : ''}`}
      onClick={() => {
        if (!suppressExplanation) onToggleExplanation(damage);
        onClick?.(damage.id);
      }}
      onPointerEnter={() => onHover?.(damage.id)}
      onDragOver={(event) => { if (onDrop) event.preventDefault(); }}
      onDrop={(event) => {
        if (!onDrop) return;
        event.preventDefault();
        onDrop(event.dataTransfer.getData('text/plain'), damage.id);
      }}
    >
      <span aria-hidden="true">{isFullyRepaired ? '✓' : ''}</span>
    </button>
  );
}

export function DocumentCanvas({
  document,
  damages,
  image,
  cleanImage,
  interactive = false,
  selectedTool,
  onDamageClick,
  onDamageHover,
  onToolDrop,
  showRemoved = false,
}) {
  const [activeExplanation, setActiveExplanation] = useState(null);
  const visibleDamages = damages.filter((damage) => showRemoved || damage.status !== 'removed' || damage.repaired);

  useEffect(() => {
    if (!activeExplanation) return undefined;
    const timer = window.setTimeout(() => setActiveExplanation(null), 3000);
    return () => window.clearTimeout(timer);
  }, [activeExplanation]);

  return (
    <div className="stage2-document-canvas">
      <img src={image || document.img} alt={`Документ «${document.title}»`} />
      {cleanImage && damages.filter((damage) => damage.status === 'removed' && !damage.repaired).map((damage) => {
        const x = damage.x ?? damage.position?.[0] ?? 30;
        const y = damage.y ?? damage.position?.[1] ?? 30;
        const radius = damage.radius || 4;
        return (
          <div
            className="restored-window"
            key={`restored-${damage.id}`}
            aria-label={`Восстановлен участок: ${damage.name}`}
            style={{
              left: `${x}%`,
              top: `${y}%`,
              width: `${radius * 2}%`,
              height: `${radius * 2}%`,
              backgroundImage: `url(${cleanImage})`,
              backgroundSize: `${100 / (radius * 2)}% ${100 / (radius * 2)}%`,
              backgroundPosition: `${((x - radius) / (100 - radius * 2)) * 100}% ${((y - radius) / (100 - radius * 2)) * 100}%`,
            }}
          />
        );
      })}
      <div className="document-texture" aria-hidden="true" />
      {visibleDamages.map((damage) => (
        <DefectMarker
          key={damage.id}
          damage={damage}
          onClick={interactive ? onDamageClick : undefined}
          onHover={interactive ? onDamageHover : undefined}
          onDrop={interactive ? onToolDrop : undefined}
          isExplanationOpen={activeExplanation?.id === damage.id}
          suppressExplanation={Boolean(selectedTool)}
          onToggleExplanation={(selectedDamage) => setActiveExplanation((current) => (
            current?.id === selectedDamage.id ? null : selectedDamage
          ))}
        />
      ))}
      {activeExplanation && (
        <aside className="damage-explanation" role="status">
          <button className="damage-explanation-close" type="button" aria-label="Закрыть объяснение" onClick={() => setActiveExplanation(null)}>×</button>
          <strong>{activeExplanation.name}</strong>
          <p>{activeExplanation.status === 'softened'
            ? 'Повреждение размочено; теперь его можно осторожно снять скальпелем.'
            : damageExplanations[activeExplanation.kind] || 'Этот участок документа повреждён и требует бережной обработки.'}</p>
        </aside>
      )}
    </div>
  );
}

export function ToolPalette({ tools, selectedTool, onSelect, onToolPointerDown, disabledTools = [] }) {
  return (
    <div className="tool-palette cleaning-tool-palette" aria-label="Инструменты">
      {tools.map((tool) => {
        const disabled = disabledTools.includes(tool.id);
        return (
          <button
            className={`tool-card tool-${tool.id} ${selectedTool === tool.id ? 'is-selected' : ''} ${disabled ? 'is-disabled' : ''}`}
            key={tool.id}
            type="button"
            draggable={!disabled}
            disabled={disabled}
            aria-pressed={selectedTool === tool.id}
            onClick={() => onSelect(tool.id)}
            onPointerDown={(event) => onToolPointerDown?.(tool.id, event)}
            onDragStart={(event) => {
              event.dataTransfer.setData('text/plain', tool.id);
              event.dataTransfer.effectAllowed = 'move';
            }}
          >
            <span className="tool-symbol" aria-hidden="true">
              {tool.icon ? <img src={tool.icon} alt="" /> : tool.symbol}
            </span>
            <span className="tool-name">{tool.name}</span>
          </button>
        );
      })}
    </div>
  );
}

function StepHeading({ eyebrow, title, description }) {
  return (
    <div className="step-heading">
      <p className="eyebrow">Архив · {eyebrow}</p>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

export function InitialPhotoStep({ session, onCapture }) {
  const [isFlashActive, setIsFlashActive] = useState(false);
  const damageList = session.originalSnapshot?.damages || session.damages.filter((damage) => damage.status !== 'removed');

  const captureSnapshot = () => {
    if (session.originalSnapshot) return;
    setIsFlashActive(true);
    window.setTimeout(() => setIsFlashActive(false), 520);
    onCapture();
  };

  return (
    <section className="restoration-step initial-photo-step">
      <StepHeading
        eyebrow="Шаг 1 · фотофиксация"
        title="Зафиксируйте исходное состояние"
      />
      <div className="photo-layout">
        <div className="photo-document-panel">
          <div className={`snapshot-flash-frame ${isFlashActive ? 'is-flashing' : ''}`}>
            <DocumentCanvas
              document={session.document}
              damages={damageList}
              image={session.originalSnapshot?.image}
            />
            <span className="snapshot-flash" aria-hidden="true" />
          </div>
          <div className="photo-panel-footer">
            <p className="canvas-caption">{session.document.title}</p>
            <button className="archive-button" type="button" onClick={captureSnapshot} disabled={Boolean(session.originalSnapshot)}>
              {session.originalSnapshot ? 'Снимок сохранён' : 'Сделать снимок'}
            </button>
          </div>
        </div>
      </div>
    </section>
  );
}

export function CleaningStep({ session, selectedTool, heldToolId, isToolHeld, onHeldDamageHover, onSelectTool, onApplyTool, onToolPointerDown }) {
  const tools = repairTools.filter((tool) => tool.effects.dry || tool.effects.paper);
  const disabledTools = session.strategy !== 'water' ? ['water-cloth'] : [];
  const remaining = session.damages.filter((damage) => (dryKinds.includes(damage.kind) || paperKinds.includes(damage.kind)) && damage.status !== 'removed');

  return (
    <section className="restoration-step">
      <StepHeading
        eyebrow="Шаг 2 · очистка документа"
        title="Очистите документ и восстановите бумагу"
      />
      <div className="work-area">
        <div className="work-document-panel">
          <DocumentCanvas
            document={session.document}
            damages={session.damages}
            cleanImage={session.cleanImg}
            interactive
            selectedTool={selectedTool}
            onDamageClick={(damageId) => !isToolHeld && selectedTool && onApplyTool(selectedTool, damageId)}
            onDamageHover={(damageId) => {
              if (!isToolHeld || !heldToolId) return;
              onHeldDamageHover(damageId);
              onApplyTool(heldToolId, damageId);
            }}
            onToolDrop={(toolId, damageId) => {
              onHeldDamageHover(damageId);
              onApplyTool(toolId, damageId);
            }}
          />
          <p className="canvas-caption">Осталось повреждений: {remaining.length}</p>
        </div>
        <aside className="tool-side-panel">
          <h3>Инструменты</h3>
          <ToolPalette tools={tools} selectedTool={selectedTool} onSelect={onSelectTool} onToolPointerDown={onToolPointerDown} disabledTools={disabledTools} />
          {session.strategy !== 'water' && <p className="warning-note compact-note">Влажная салфетка недоступна при сухой обработке.</p>}
          <p className="interaction-hint">Зажмите инструмент и наведите его на соответствующее повреждение.</p>
        </aside>
      </div>
    </section>
  );
}

export function DryingStep({ onWrongTool, onDryComplete }) {
  const [drying, setDrying] = useState(false);
  const [isComplete, setIsComplete] = useState(false);
  const [weightPhase, setWeightPhase] = useState('hidden');
  const [selectedTool, setSelectedTool] = useState(null);
  const [heldTool, setHeldTool] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [errorAnimation, setErrorAnimation] = useState(0);
  const tools = repairTools.filter((tool) => tool.effects.drying);

  const finishHeldTool = (event) => {
    if (!heldTool) return;
    const isOverDryingDesk = window.document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-drying-desk]');
    if (isOverDryingDesk) useTool(heldTool.toolId);
    setHeldTool(null);
    setIsDragOver(false);
  };

  useEffect(() => {
    if (!heldTool) return undefined;
    const moveTool = (event) => setHeldTool((current) => current
      ? { ...current, x: event.clientX, y: event.clientY }
      : current);

    window.addEventListener('pointermove', moveTool);
    window.addEventListener('pointerup', finishHeldTool);
    window.addEventListener('pointercancel', finishHeldTool);
    return () => {
      window.removeEventListener('pointermove', moveTool);
      window.removeEventListener('pointerup', finishHeldTool);
      window.removeEventListener('pointercancel', finishHeldTool);
    };
  }, [heldTool?.toolId, drying, isComplete]);

  useEffect(() => {
    if (!drying) return undefined;
    const timer = window.setTimeout(() => {
      setDrying(false);
      setIsComplete(true);
      onDryComplete();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [drying, onDryComplete]);

  useEffect(() => {
    if (weightPhase === 'hidden') return undefined;
    const timer = window.setTimeout(() => {
      setWeightPhase((current) => current === 'placed' ? 'leaving' : 'hidden');
    }, weightPhase === 'placed' ? 3000 : 700);
    return () => window.clearTimeout(timer);
  }, [weightPhase]);

  const useTool = (toolId) => {
    if (drying || isComplete) return;
    setSelectedTool(null);
    if (toolId === 'blotter') {
      setWeightPhase('placed');
      setDrying(true);
      return;
    }
    onWrongTool(tools.find((item) => item.id === toolId)?.effects.drying.errorDamage);
    setErrorAnimation((current) => current + 1);
  };

  const dropTool = (event) => {
    event.preventDefault();
    if (heldTool) return;
    setIsDragOver(false);
    useTool(event.dataTransfer.getData('text/plain'));
  };

  const activateDocument = (event) => {
    if (event.type === 'keydown') {
      if (event.key !== 'Enter' && event.key !== ' ') return;
      event.preventDefault();
    }
    if (selectedTool) useTool(selectedTool);
  };

  return (
    <section className="restoration-step drying-restoration-step">
      <StepHeading
        eyebrow="Шаг 3 · сушка"
        title="Высушите документ без нагрева"
      />
      {errorAnimation > 0 && <span className="drying-error-flash" key={errorAnimation} aria-hidden="true" />}
      <div className="drying-layout">
        <div
          className={`drying-desk ${isDragOver ? 'is-drop-target' : ''}`}
          data-drying-desk="true"
          onDragOver={(event) => { event.preventDefault(); setIsDragOver(true); }}
          onDragEnter={(event) => { event.preventDefault(); setIsDragOver(true); }}
          onDragLeave={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget)) setIsDragOver(false);
          }}
          onDrop={dropTool}
          onClick={activateDocument}
          onKeyDown={activateDocument}
          role="button"
          tabIndex={0}
          aria-label="Рабочий стол с мокрым документом. Перетащите сюда инструмент или выберите его и нажмите на документ."
        >
          <article className={`drying-document ${drying ? 'is-drying' : ''} ${isComplete ? 'is-dry' : ''} ${errorAnimation ? 'has-error' : ''}`} key={errorAnimation}>
            <img className="drying-document-image" src={restartImage} alt="Мокрый архивный документ" />
            <span className="drying-wet-overlay" aria-hidden="true" />
            {weightPhase !== 'hidden' && (
              <span className={`drying-placed-weight ${weightPhase === 'leaving' ? 'is-leaving' : ''}`} aria-label="Фильтровальная бумага с грузом">
                <img src={filterPaperIcon} alt="" />
              </span>
            )}
          </article>
        </div>
        <div className="drying-options tool-side-panel">
          <h3>Инструменты</h3>
          <div className="drying-tool-palette">
            {tools.map((tool) => (
              <button
                className={`drying-tool-card ${selectedTool === tool.id ? 'is-selected' : ''}`}
                key={tool.id}
                type="button"
                draggable={false}
                disabled={drying || isComplete}
                aria-pressed={selectedTool === tool.id}
                onClick={() => setSelectedTool(tool.id)}
                onPointerDown={(event) => {
                  if (drying || isComplete) return;
                  event.preventDefault();
                  setHeldTool({ toolId: tool.id, x: event.clientX, y: event.clientY });
                }}
              >
                <span className="drying-tool-icon" aria-hidden="true"><img src={dryingToolIcons[tool.id]} alt="" /></span>
                <span className="drying-tool-copy">
                  <strong>{tool.name === 'Фильтровальная бумага с грузом' ? 'Фильтровальная бумага' : tool.name}</strong>
                  {tool.id === 'blotter' && <small className="drying-tool-subtitle">с грузом</small>}
                  <small className="drying-tool-description">{tool.description}</small>
                </span>
              </button>
            ))}
          </div>
          <p className="interaction-hint drying-zone-hint">Перетащите инструмент на документ.</p>
        </div>
      </div>
      {heldTool && (() => {
        const tool = tools.find((item) => item.id === heldTool.toolId);
        if (!tool) return null;
        return (
          <span className="held-tool-cursor" aria-hidden="true" style={{ left: heldTool.x, top: heldTool.y }}>
            <img src={dryingToolIcons[tool.id]} alt="" />
          </span>
        );
      })()}
    </section>
  );
}

export function FinalPhotoStep({ session, onCapture }) {
  const [isFlashActive, setIsFlashActive] = useState(false);

  const captureSnapshot = () => {
    setIsFlashActive(true);
    window.setTimeout(() => setIsFlashActive(false), 520);
    onCapture();
  };

  if (session.finalSnapshot) {
    return (
      <section className="restoration-step">
          <StepHeading
          eyebrow="Шаг 4 · итоговая фотофиксация"
          title="Итоговый снимок сохранён"
          description="Работа с этим документом завершена. Продолжите, чтобы перейти к следующему документу."
        />
        <div className="final-photo-prompt is-snapshot-saved">
          <div className={`snapshot-flash-frame ${isFlashActive ? 'is-flashing' : ''}`}>
            <DocumentCanvas document={session.document} damages={session.damages} cleanImage={session.cleanImg} />
            <span className="snapshot-flash" aria-hidden="true" />
          </div>
          <div>
            <p className="card-kicker">После реставрации</p>
            <h3>{session.document.title}</h3>
            <p>Снимок сохранён. Сравнение исходного состояния и результата будет доступно в конце игры.</p>
            <button className="archive-button" type="button" disabled>Итоговый снимок сохранён</button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="restoration-step">
      <StepHeading
        eyebrow="Шаг 4 · итоговая фотофиксация"
        title="Сохраните результат реставрации"
        description="Сделайте итоговый снимок. Сравнение с исходным состоянием будет доступно в конце игры."
      />
        <div className="final-photo-prompt is-snapshot-pending">
        <div className={`snapshot-flash-frame ${isFlashActive ? 'is-flashing' : ''}`}>
          <DocumentCanvas document={session.document} damages={session.damages} cleanImage={session.cleanImg} />
          <span className="snapshot-flash" aria-hidden="true" />
        </div>
        <div>
          <p className="card-kicker">После реставрации</p>
          <h3>{session.document.title}</h3>
          <p>На изображении останутся только необработанные дефекты и следы ошибок.</p>
          <button className="archive-button" type="button" onClick={captureSnapshot}>Сделать итоговый снимок</button>
        </div>
      </div>
    </section>
  );
}

export { dryKinds, paperKinds };
