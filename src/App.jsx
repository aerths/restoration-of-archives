import { useEffect, useState } from 'react';
import documents from './data/documents.js';
import HelpGuide from './components/HelpGuide.jsx';
import StageTwo from './components/StageTwo.jsx';

const safeRanges = {
  массовый: { temperature: [40, 60], humidity: [40, 60], light: [20, 50] },
  ценный: { temperature: [45, 55], humidity: [45, 55], light: [15, 35] },
  ОЦД: { temperature: [48, 52], humidity: [48, 52], light: [10, 20] },
};

const sliderInfo = {
  temperature: { label: 'Температура', icon: '🌡️' },
  humidity: { label: 'Влажность', icon: '💧' },
  light: { label: 'Свет', icon: '☀️' },
};

const initialSettings = { temperature: 0, humidity: 0, light: 0 };
const restorationDocumentIds = [2, 5];
const stageOneDamageInfo = {
  temperature: { kind: 'deformation', name: 'деформация', position: [13, 67], affectsText: false },
  humidity: { kind: 'stain', name: 'пятно', position: [83, 22], affectsText: true },
  light: { kind: 'fading', name: 'выцветание', position: [82, 79], affectsText: true },
};

function isInSafeRange(value, range) {
  return value >= range[0] && value <= range[1];
}

function getStageOneDamages(document, settings) {
  const ranges = safeRanges[document.category];
  return Object.keys(sliderInfo)
    .filter((type) => !isInSafeRange(settings[type], ranges[type]))
    .map((type) => ({
      id: `stage1-${type}`,
      ...stageOneDamageInfo[type],
    }));
}

function createWorkbenchResult(document) {
  const settings = { ...initialSettings };
  return {
    document,
    settings,
    fixed: false,
    documentState: { damages: getStageOneDamages(document, settings) },
  };
}

function ConditionLabel({ condition }) {
  return <span className="condition-label">{condition}</span>;
}

function CardTitle({ title }) {
  const words = title.trim().split(/\s+/);
  const lastWord = words.pop();

  return <>{words.join(' ')}<br />{lastWord}</>;
}

function EnvironmentSlider({ type, value, range, disabled, onChange }) {
  const info = sliderInfo[type];
  const isSafe = isInSafeRange(value, range);

  return (
    <div className="environment-slider">
      <div className="slider-heading">
        <span className="slider-name"><span className="slider-icon" aria-hidden="true">{info.icon}</span>{info.label}</span>
        <output className={isSafe ? 'safe' : 'unsafe'}>{value}</output>
      </div>
      <input
        type="range"
        min="0"
        max="100"
        value={value}
        disabled={disabled}
        style={{ accentColor: isSafe ? '#6f8e5c' : '#a24c3e' }}
        aria-label={info.label}
        onChange={(event) => onChange(Number(event.target.value))}
      />
      {/* <div className={`range-indicator ${isSafe ? 'safe' : 'unsafe'}`} aria-hidden="true" /> */}
      <div className={`range-status ${isSafe ? 'safe' : 'unsafe'}`}>
        <span>{isSafe ? 'В диапозоне' : 'Вне диапозона'}</span>
        <span>{range[0]}–{range[1]}</span>
      </div>
    </div>
  );
}

function RestorationCard({ document, result, onChange, onFix }) {
  const ranges = safeRanges[document.category];
  const hasBeenFixed = result.fixed;

  return (
    <article className={`restoration-card ${hasBeenFixed ? 'is-fixed' : ''}`}>
      <header className="restoration-card-header">
        <div>
          <p className="card-kicker">Документ {document.id}</p>
          <h2>{document.title}</h2>
        </div>
        {hasBeenFixed && <span className="fixed-mark">Зафиксировано</span>}
      </header>
      <dl className="document-facts">
        <div><dt>Категория</dt><dd>{document.category}</dd></div>
        <div><dt>Бумага</dt><dd>{document.paperType}</dd></div>
        <div><dt>Состояние</dt><dd><ConditionLabel condition={document.condition} /></dd></div>
      </dl>
      <div className="sliders-list">
        {Object.keys(sliderInfo).map((type) => (
          <EnvironmentSlider
            key={type}
            type={type}
            value={result.settings[type]}
            range={ranges[type]}
            disabled={hasBeenFixed}
            onChange={(value) => onChange(type, value)}
          />
        ))}
      </div>
      <button className="fix-button" disabled={hasBeenFixed} onClick={onFix}>
        {hasBeenFixed ? 'Параметры зафиксированы' : 'Зафиксировать'}
      </button>
    </article>
  );
}

function DocumentCard({ document, choice, onChoose, onOpen }) {
  return (
    <article className="document-card">
      <button className="document-preview" onClick={onOpen} aria-label={`Подробнее: ${document.title}`}>
        <img className={document.condition === 'ветхое' ? 'aged-image' : ''} src={document.img} alt={`Изображение документа «${document.title}»`} />
        {choice && <span className={`choice-badge ${choice === 'restore' ? 'badge-restore' : 'badge-keep'}`}>
          {choice === 'restore' ? 'На реставрацию' : 'Оставить'}
        </span>}
        <span className="zoom-hint">Нажмите, чтобы рассмотреть</span>
      </button>
      <h2><CardTitle title={document.title} /></h2>
      <div className="card-actions" aria-label={`Выбор для документа «${document.title}»`}>
        <button className={`choice-button keep-button ${choice === 'keep' ? 'selected' : ''}`} aria-pressed={choice === 'keep'} onClick={() => onChoose('keep')}>Оставить</button>
        <button className={`choice-button restore-button ${choice === 'restore' ? 'selected' : ''}`} aria-pressed={choice === 'restore'} onClick={() => onChoose('restore')}>На реставрацию</button>
      </div>
    </article>
  );
}

function DocumentModal({ document, onClose }) {
  useEffect(() => {
    const previousOverflow = window.document.body.style.overflow;
    window.document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop" onMouseDown={(event) => { if (event.target === event.currentTarget) onClose(); }}>
      <section className="modal-window document-modal-window" role="dialog" aria-modal="true" aria-labelledby="modal-title">
        <button className="modal-close" onClick={onClose} aria-label="Закрыть окно">×</button>
        <div className="document-info">
          <p className="eyebrow">Архивная карточка</p>
          <h2 id="modal-title">{document.title}</h2>
          <dl>
            <div><dt>Категория:</dt><dd>{document.category}</dd></div>
            <div><dt>Тип бумаги:</dt><dd>{document.paperType}</dd></div>
            <div><dt>Состояние:</dt><dd>{document.condition}</dd></div>
          </dl>
          <p>{document.description}</p>
        </div>
        <img className={`modal-image ${document.condition === 'ветхое' ? 'aged-image' : ''}`} src={document.img} alt={`Увеличенное изображение: ${document.title}`} />
      </section>
    </div>
  );
}

function StartInstructionsModal({ onClose }) {
  useEffect(() => {
    const previousOverflow = window.document.body.style.overflow;
    window.document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop start-instructions-backdrop">
      <section className="modal-window start-instructions-window" role="dialog" aria-modal="true" aria-labelledby="start-instructions-title">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Закрыть инструкцию и начать игру">×</button>
        <p className="eyebrow">Архивная миссия</p>
        <h2 id="start-instructions-title">Правила игры</h2>
        <p className="start-instructions-intro">Вам предстоит оценить состояние архивных документов и подготовить часть из них к реставрации.</p>
        <ol className="start-instructions-list">
          <li><strong>Первичный осмотр.</strong> Просмотрите карточки документов: нажмите на изображение, чтобы прочитать описание и рассмотреть состояние. Необходимо правильно определить документы, которые нуждаются в реставрации.</li>
          <li><strong>Подготовка среды.</strong> Для каждого выбранного документа настройте температуру, влажность и освещение в безопасном диапазоне и зафиксируйте параметры.</li>
          <li><strong>Реставрация.</strong> Сделайте исходный снимок, удалите загрязнения и повреждения подходящими инструментами.</li>
          <li><strong>Сушка.</strong> Высушите документ правильным способом.</li>
          <li><strong>Сравнение и оценка.</strong> Сделайте итоговый снимок, сравните его с исходным и посмотрите, как качество реставрации повлияло на результат.</li>
        </ol>
      </section>
    </div>
  );
}

function StorageSettingsIntroModal({ selectedDocuments, onClose }) {
  useEffect(() => {
    const previousOverflow = window.document.body.style.overflow;
    window.document.body.style.overflow = 'hidden';
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [onClose]);

  return (
    <div className="modal-backdrop start-instructions-backdrop">
      <section className="modal-window start-instructions-window" role="dialog" aria-modal="true" aria-labelledby="storage-intro-title">
        <button className="modal-close" type="button" onClick={onClose} aria-label="Закрыть пояснение">×</button>
        <p className="eyebrow">Этап 1 · подготовка среды</p>
        <h2 id="storage-intro-title">Почему важны условия хранения</h2>
        <p className="start-instructions-intro">Температура влияет на скорость старения бумаги, влажность помогает избежать пересыхания и плесени, а избыток света приводит к выцветанию. Чем ценнее документ, тем уже безопасный диапазон.</p>
        <ol className="start-instructions-list">
          {selectedDocuments.map((document) => {
            const ranges = safeRanges[document.category];
            return (
              <li key={document.id}>
                <strong>{document.title}</strong> · категория «{document.category}». Выставьте температуру {ranges.temperature[0]}–{ranges.temperature[1]}, влажность {ranges.humidity[0]}–{ranges.humidity[1]} и освещение {ranges.light[0]}–{ranges.light[1]}. Эти границы учитывают ценность документа и помогают предотвратить новые повреждения.
              </li>
            );
          })}
        </ol>
      </section>
    </div>
  );
}

function SelectionErrorModal({ onClose }) {
  useEffect(() => {
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop selection-error-backdrop">
      <section className="modal-window selection-error-window" role="alertdialog" aria-modal="true" aria-labelledby="selection-error-title" aria-describedby="selection-error-message">
        <p className="eyebrow">Проверка выбора</p>
        <h2 id="selection-error-title">Выбраны неправильные документы</h2>
        <p id="selection-error-message">Проверьте свой выбор и попробуйте заново.</p>
        <button className="continue-button" type="button" onClick={onClose}>Попробовать снова</button>
      </section>
    </div>
  );
}

function StorageSettingsErrorModal({ onRetry }) {
  return (
    <div className="modal-backdrop selection-error-backdrop">
      <section className="modal-window selection-error-window" role="alertdialog" aria-modal="true" aria-labelledby="storage-error-title" aria-describedby="storage-error-message">
        <p className="eyebrow">Проверка условий хранения</p>
        <h2 id="storage-error-title">Условия настроены неправильно</h2>
        <p id="storage-error-message">Исправьте параметры, которые находятся вне зелёной зоны, и попробуйте снова.</p>
        <button className="continue-button" type="button" onClick={onRetry}>Попробовать снова</button>
      </section>
    </div>
  );
}

function Workbench({ selectedDocuments, onBack }) {
  const [results, setResults] = useState(() => selectedDocuments.map(createWorkbenchResult));
  const [showStageTwo, setShowStageTwo] = useState(false);
  const [showStorageError, setShowStorageError] = useState(false);
  const [showStorageIntro, setShowStorageIntro] = useState(true);
  const allFixed = results.length > 0 && results.every((result) => result.fixed);

  useEffect(() => {
    setResults(selectedDocuments.map(createWorkbenchResult));
    setShowStageTwo(false);
    setShowStorageError(false);
  }, [selectedDocuments]);

  if (showStageTwo) {
    return <StageTwo results={results} onBack={() => setShowStageTwo(false)} onExit={() => { setShowStageTwo(false); onBack(); }} />;
  }

  const updateSetting = (documentId, type, value) => {
    setResults((current) => current.map((result) => {
      if (result.document.id !== documentId) return result;
      const settings = { ...result.settings, [type]: value };
      return {
        ...result,
        settings,
        documentState: { ...result.documentState, damages: getStageOneDamages(result.document, settings) },
      };
    }));
  };

  const fixDocument = (documentId) => {
    setResults((current) => current.map((result) => result.document.id === documentId
      ? { ...result, fixed: true }
      : result));
  };

  const continueToRestoration = () => {
    if (results.some((result) => result.documentState.damages.length > 0)) {
      setShowStorageError(true);
      return;
    }
    setShowStageTwo(true);
  };

  const retryStorageSettings = () => {
    setResults((current) => current.map((result) => result.documentState.damages.length > 0
      ? { ...result, fixed: false }
      : result));
    setShowStorageError(false);
  };

  return (
    <main className="workbench page-shell" onContextMenu={(event) => event.preventDefault()}>
      <header className="page-header workbench-header">
        <h1>Настройка условий хранения</h1>
      </header>
      {selectedDocuments.length ? <section className="restoration-grid" aria-label="Документы на реставрацию">
        {results.map((result) => <RestorationCard
          key={result.document.id}
          document={result.document}
          result={result}
          onChange={(type, value) => updateSetting(result.document.id, type, value)}
          onFix={() => fixDocument(result.document.id)}
        />)}
      </section> : <p className="empty-note">Вы не выбрали документы для реставрации.</p>}
      <footer className="action-bar stage-action-bar">
        <span className="marked-count" aria-live="polite">Зафиксировано: {results.filter((result) => result.fixed).length} из {results.length}</span>
        <button className="continue-button" disabled={!allFixed} onClick={continueToRestoration}>Перейти к реставрации <span aria-hidden="true">→</span></button>
      </footer>
      <HelpGuide stage="environment" />
      {showStorageError && <StorageSettingsErrorModal onRetry={retryStorageSettings} />}
      {showStorageIntro && <StorageSettingsIntroModal selectedDocuments={selectedDocuments} onClose={() => setShowStorageIntro(false)} />}
    </main>
  );
}

export default function App() {
  const [choices, setChoices] = useState({});
  const [activeDocument, setActiveDocument] = useState(null);
  const [showWorkbench, setShowWorkbench] = useState(false);
  const [hasStarted, setHasStarted] = useState(false);
  const [showSelectionError, setShowSelectionError] = useState(false);
  const markedCount = Object.keys(choices).length;
  const selectedDocuments = documents.filter((item) => choices[item.id] === 'restore');
  const hasRequiredRestorationDocuments = restorationDocumentIds.every((id) => selectedDocuments.some((item) => item.id === id))
    && selectedDocuments.length === restorationDocumentIds.length;
  const continueFromSelection = () => {
    if (hasRequiredRestorationDocuments) {
      setShowWorkbench(true);
      return;
    }
    setShowSelectionError(true);
  };

  if (showWorkbench) return <Workbench selectedDocuments={selectedDocuments} onBack={() => setShowWorkbench(false)} />;

  if (!hasStarted) return <StartInstructionsModal onClose={() => setHasStarted(true)} />;

  return (
    <main className="page-shell document-selection-page" onContextMenu={(event) => event.preventDefault()}>
      <header className="page-header">
        <p className="eyebrow">Архив · первичный осмотр</p>
        <h1>Реставрация архивных документов</h1>
        {/* <p className="intro">Выберите для реставрации документы №2 и №5. Остальные документы можно оставить.</p> */}
      </header>
      <section className="documents-grid" aria-label="Документы для оценки">
        {documents.map((item) => <DocumentCard key={item.id} document={item} choice={choices[item.id]} onChoose={(choice) => setChoices((current) => ({ ...current, [item.id]: choice }))} onOpen={() => setActiveDocument(item)} />)}
      </section>
      <footer className="action-bar">
        <span className="marked-count" aria-live="polite">Отмечено: {markedCount} из {documents.length} · На реставрацию: {selectedDocuments.length} из {restorationDocumentIds.length}</span>
        <button className="continue-button" disabled={markedCount !== documents.length} onClick={continueFromSelection}>Перейти к реставрации <span aria-hidden="true">→</span></button>
      </footer>
      {activeDocument && <DocumentModal document={activeDocument} onClose={() => setActiveDocument(null)} />}
      {showSelectionError && <SelectionErrorModal onClose={() => setShowSelectionError(false)} />}
      <HelpGuide stage="selection" />
    </main>
  );
}
