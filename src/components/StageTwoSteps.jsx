import { useEffect, useState } from 'react';
import repairTools from '../data/repair-tools.js';
import dryerImage from '../icons/fen.jpg';
import ironImage from '../icons/utyg.jpg';
import blotterImage from '../icons/filt_with_gruz.jpg';

const dryingImages = {
  dryer: dryerImage,
  iron: ironImage,
  blotter: blotterImage,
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
  loss: 'Утрачен фрагмент бумаги, поэтому участок нуждается в восполнении.',
  stain: 'Пятно изменило цвет бумаги и может затрагивать текст.',
  deformation: 'Деформация изменила форму листа из-за неправильных условий хранения.',
  fading: 'Выцветание снизило контраст текста и изображения.',
};

export function DefectMarker({ damage, onClick, onHover, onDrop, isExplanationOpen, onToggleExplanation, suppressExplanation = false }) {
  const [left, top] = damage.position || [50, 50];
  const isRemoved = damage.status === 'removed';

  return (
    <button
      className={`defect-marker defect-${damage.kind} ${damage.source === 'stage1' ? 'marker-stage1' : ''} ${damage.status === 'softened' ? 'is-softened' : ''} ${damage.error ? 'has-error' : ''} ${damage.repaired ? 'is-repaired' : ''}`}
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
      <span aria-hidden="true">{isRemoved ? '✓' : ''}</span>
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

export function ToolPalette({ tools, selectedTool, onSelect, onToolPointerDown, disabledTools = [], drying = false }) {
  return (
    <div className="tool-palette" aria-label="Инструменты">
      {tools.map((tool) => {
        const disabled = disabledTools.includes(tool.id);
        return (
          <button
            className={`tool-card ${drying ? 'drying-tool-card' : ''} ${selectedTool === tool.id ? 'is-selected' : ''} ${disabled ? 'is-disabled' : ''}`}
            key={tool.id}
            type="button"
            disabled={disabled}
            aria-pressed={selectedTool === tool.id}
            onClick={() => onSelect(tool.id)}
            onPointerDown={(event) => onToolPointerDown?.(tool.id, event)}
          >
            <span className="tool-name">{tool.name}</span>
            {drying ? (
              <span className="drying-tool-image" aria-hidden="true"><img src={dryingImages[tool.id]} alt="" /></span>
            ) : (
              <>
                <span className="tool-symbol" aria-hidden="true">
                  {tool.icon ? <img src={tool.icon} alt="" /> : tool.symbol}
                </span>
                <span className="tool-description">{tool.description}</span>
              </>
            )}
            {disabled && <span className="tool-lock">Заблокировано тестом</span>}
          </button>
        );
      })}
    </div>
  );
}

function StepHeading({ eyebrow, title, description }) {
  return (
    <div className="step-heading">
      <p className="eyebrow">{eyebrow}</p>
      <h2>{title}</h2>
      <p>{description}</p>
    </div>
  );
}

export function InitialPhotoStep({ session, onCapture }) {
  const damageList = session.originalSnapshot?.damages || session.damages.filter((damage) => damage.status !== 'removed');

  return (
    <section className="restoration-step initial-photo-step">
      <StepHeading
        eyebrow="Шаг 1 · фотофиксация"
        title="Зафиксируйте исходное состояние"
      />
      <div className="photo-layout">
        <div className="photo-document-panel">
          <DocumentCanvas
            document={session.document}
            damages={damageList}
            image={session.originalSnapshot?.image}
          />
          <div className="photo-panel-footer">
            <p className="canvas-caption">{session.document.title}</p>
            <button className="archive-button" type="button" onClick={onCapture} disabled={Boolean(session.originalSnapshot)}>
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
            onToolDrop={onApplyTool}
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
  const [message, setMessage] = useState('');
  const tools = repairTools.filter((tool) => tool.effects.drying);

  useEffect(() => {
    if (!drying) return undefined;
    const timer = window.setTimeout(() => {
      setDrying(false);
      onDryComplete();
    }, 1800);
    return () => window.clearTimeout(timer);
  }, [drying, onDryComplete]);

  const selectTool = (toolId) => {
    if (drying) return;
    if (toolId === 'blotter') {
      setMessage('Документ сохнет под фильтровальной бумагой с грузом…');
      setDrying(true);
      return;
    }
    const tool = tools.find((item) => item.id === toolId);
    onWrongTool(tool.effects.drying.errorDamage);
    setMessage(`${tool.name} повредил лист. Выберите фильтровальную бумагу с грузом.`);
  };

  return (
    <section className="restoration-step">
      <StepHeading
        eyebrow="Шаг 3 · сушка"
        title="Высушите документ без нагрева"
      />
      <div className="drying-layout">
        <div className={`drying-illustration ${drying ? 'is-drying' : ''}`} aria-hidden="true">
          <span className="paper-stack paper-top" />
          <span className="paper-stack paper-document" />
          <span className="paper-weight" />
          <span className="drying-stamp">АРХИВ</span>
        </div>
        <div className="drying-options tool-side-panel">
          <h3>Способ сушки</h3>
          <ToolPalette tools={tools} onSelect={selectTool} selectedTool={drying ? 'blotter' : null} drying />
          
        </div>
      </div>
    </section>
  );
}

function DamageList({ damages }) {
  if (!damages.length) return <p className="no-damages">Видимых дефектов не осталось.</p>;
  return <ul className="damage-list">{damages.map((damage) => <li key={damage.id}>{damage.name}</li>)}</ul>;
}

export function FinalPhotoStep({ session, readability, onCapture }) {
  if (!session.finalSnapshot) {
    return (
      <section className="restoration-step">
        <StepHeading
          eyebrow="Шаг 5 · итоговая фотофиксация"
          title="Сохраните результат реставрации"
          description="Сделайте второй снимок. Он будет сопоставлен с неизменённым исходным состоянием."
        />
        <div className="final-photo-prompt">
          <DocumentCanvas document={session.document} damages={session.damages} cleanImage={session.cleanImg} />
          <div>
            <p className="card-kicker">После реставрации</p>
            <h3>{session.document.title}</h3>
            <p>На изображении останутся только необработанные дефекты и следы ошибок.</p>
            <button className="archive-button" type="button" onClick={onCapture}>Сделать итоговый снимок</button>
          </div>
        </div>
      </section>
    );
  }

  const startImage = session.originalSnapshot?.image || session.document.img;
  const endImage = session.finalSnapshot.image;

  return (
    <section className="restoration-step">
      <StepHeading
        eyebrow="Сравнение и оценка"
        title="До и после реставрации"
        description="Исходный снимок сохранён отдельно. Чистое изображение документа показывается, если оно есть в архивных данных."
      />
      <div className="comparison-grid">
        <article className="comparison-card">
          <div className="comparison-title"><span>01</span><h3>Исходное состояние</h3></div>
          <DocumentCanvas document={session.document} damages={session.originalSnapshot?.damages || []} image={startImage} />
          <DamageList damages={session.originalSnapshot?.damages || []} />
        </article>
        <article className="comparison-card is-after">
          <div className="comparison-title"><span>02</span><h3>После реставрации</h3></div>
           <DocumentCanvas document={session.document} damages={session.finalSnapshot.damages} image={endImage} cleanImage={session.cleanImg} />
          <DamageList damages={session.finalSnapshot.damages} />
        </article>
      </div>
      <div className="readability-result">
        <span>Читаемость текста</span>
        <strong>{readability}%</strong>
        <div className="readability-track"><span style={{ width: `${readability}%` }} /></div>
      </div>
    </section>
  );
}

export { dryKinds, paperKinds };
