import { createContext, useContext, useEffect, useRef, useState } from 'react';
import './HelpGuide.css';

const SeenGuidesContext = createContext(null);

export function StageGuideProvider({ children }) {
  const seenGuides = useRef(new Set());
  return <SeenGuidesContext.Provider value={seenGuides}>{children}</SeenGuidesContext.Provider>;
}

const restorationGuides = [
  {
    title: 'Фотофиксация',
    instructions: [
      'Осмотрите документ и сфотографируйте его, чтобы сохранить исходное состояние.',
      'В карточке показаны все найденные дефекты.',
      'Снимок останется неизменным для итогового сравнения.',
    ],
  },
  {
    title: 'Очистка и восстановление бумаги',
    instructions: [
      'Зажмите инструмент и наведите его на подходящую метку, а затем нажмите на метку.',
      'Кисть убирает пыль, ластик — загрязнение, скальпель снимает жёсткий нарост.',
      'Салфетка размягчает клей, скальпель снимает размоченный клей, щипцы удаляют нитки.',
      'Японская бумага восстанавливает разрывы и утраты. Ошибочное действие подсветит участок красным.',
    ],
  },
  {
    title: 'Сушка',
    instructions: [
      'Выберите способ и дождитесь окончания сушки.',
      'После двух ошибок документ придётся начать заново.',
      'После сушки нажмите «Продолжить», чтобы перейти к следующему шагу.'
    ],
  },
  {
    title: 'Итоговая фотофиксация',
    instructions: [
      'Сделайте итоговый снимок после завершения обработки.',
      'После снимка нажмите «Продолжить», чтобы перейти к следующему документу.',
    ],
  },
   {
    title: 'Итоговое сравнение',
    instructions: [
      'После реставрации всех документов сравните исходное состояние с результатом на финальном экране.',
      'Передвигайте разделитель на изображении, чтобы увидеть исходный документ и результат реставрации.',
      'Используйте стрелку под изображением, чтобы переключаться между документами.',
    ],
  },
];

const generalGuides = {
  selection: {
    eyebrow: 'Первичный осмотр',
    title: 'Выберите документы',
    instructions: [
      'Откройте карточку документа, чтобы рассмотреть его описание и состояние.',
      'Определите каким документам необходима реставрация, остальные отметьте как «Оставить».',
      'Когда отмечены все документы, нажмите «Перейти к реставрации».',
    ],
  },
  environment: {
    eyebrow: 'Этап 1 · подготовка среды',
    title: 'Настройте условия для реставрации',
    instructions: [
      'Для каждого документа задайте температуру, относительную влажность и освещённость в пределах безопасного нормативного коридора.',
      'Допуски основаны на физико-химии целлюлозы: избыток тепла ускоряет гидролиз и окисление волокон; влажность выше 60% активирует биодеструкцию (плесень), а ниже 40% делает бумагу ломкой; свет запускает фотохимическое выцветание красителей. Документы с разной кислотностью и степенью износа требуют индивидуальных границ.',
      'Нажмите «Зафиксировать», чтобы внести выбранные параметры в протокол для каждого объекта.',
    ],
  },
};

export default function HelpGuide({ stage, stepIndex = 0, stepNumber = String(stepIndex + 1), isComplete = false }) {
  const guideId = stage === 'restoration' ? `${stage}-${stepIndex}` : stage;
  return <StageGuide key={guideId} guideId={guideId} stage={stage} stepIndex={stepIndex} stepNumber={stepNumber} isComplete={isComplete} />;
}

function StageGuide({ guideId, stage, stepIndex, stepNumber, isComplete }) {
  const seenGuides = useContext(SeenGuidesContext);
  const [isOpen, setIsOpen] = useState(() => !seenGuides.current.has(guideId));
  const panelRef = useRef(null);
  const positionClass = stage === 'environment' ? 'is-stage-one' : stage === 'selection' ? 'is-selection' : '';
  const content = stage === 'restoration'
    ? { eyebrow: isComplete ? 'Этап 2 · завершение' : `Шаг ${stepNumber} из 5`, ...restorationGuides[stepIndex] }
    : generalGuides[stage];

  useEffect(() => {
    if (!isOpen) return undefined;
    seenGuides.current.add(guideId);
    const previousFocus = document.activeElement;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    panelRef.current?.querySelector('button')?.focus();
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
      if (event.key === 'Tab') {
        event.preventDefault();
        panelRef.current?.querySelector('button')?.focus();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = previousOverflow;
      window.removeEventListener('keydown', handleKeyDown);
      if (previousFocus?.isConnected) previousFocus.focus();
    };
  }, [isOpen, guideId, seenGuides]);

  return (
    <>
      <button
        className={`help-guide-trigger ${positionClass}`}
        type="button"
        aria-label={isOpen ? 'Закрыть инструкцию' : 'Открыть инструкцию'}
        aria-expanded={isOpen}
        aria-controls="help-guide-panel"
        onClick={() => setIsOpen((current) => !current)}
      >
        !
      </button>
      {isOpen && (
        <div className={`help-guide-backdrop ${positionClass}`} onMouseDown={(event) => { if (event.target === event.currentTarget) setIsOpen(false); }}>
          <section ref={panelRef} className="help-guide-panel" id="help-guide-panel" role="dialog" aria-modal="true" aria-labelledby="help-guide-title">
            <button className="help-guide-close" type="button" aria-label="Закрыть инструкцию" onClick={() => setIsOpen(false)}>×</button>
            <div className="help-guide-content">
              <p className="eyebrow">{content.eyebrow}</p>
              <h2 id="help-guide-title">{content.title}</h2>
              <ol>
                {content.instructions.map((instruction) => <li key={instruction}>{instruction}</li>)}
              </ol>
            </div>
          </section>
        </div>
      )}
    </>
  );
}
