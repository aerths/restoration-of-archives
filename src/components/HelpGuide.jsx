import { useEffect, useState } from 'react';
import './HelpGuide.css';

const restorationGuides = [
  {
    title: 'Фотофиксация',
    instructions: [
      'Осмотрите документ и нажмите «Сделать снимок», чтобы сохранить исходное состояние.',
      'В карточке справа перечислены все найденные дефекты. Красные точки — это повреждения, полученные из-за настроек на Этапе 1.',
      'Снимок останется неизменным для итогового сравнения.',
    ],
  },
  {
    title: 'Очистка и восстановление бумаги',
    instructions: [
      'Зажмите инструмент и наведите его на подходящую метку или выберите инструмент нажатием, а затем нажмите на метку. Красные точки показывают повреждения, полученные из-за настроек на Этапе 1.',
      'Кисть убирает пыль, ластик — загрязнение, скальпель снимает жёсткий нарост.',
      'Салфетка размягчает клей, скальпель снимает размоченный клей, щипцы удаляют нитки.',
      'Японская бумага восстанавливает разрывы и утраты. Ошибочное действие подсветит участок красным. Для документа №5 используется сухая обработка, поэтому повреждения «засохший клей» у него нет.',
    ],
  },
  {
    title: 'Сушка',
    instructions: [
      'Выберите фильтровальную бумагу с грузом и дождитесь окончания сушки.',
      'Фен и утюг запрещены. После двух ошибок документ придётся начать заново.',
    ],
  },
  {
    title: 'Итоговая фотофиксация',
    instructions: [
      'Сделайте итоговый снимок после завершения обработки.',
      'После снимка нажмите «Продолжить», чтобы перейти к следующему документу.',
      'Сравнение исходного состояния и результата будет доступно после завершения реставрации всех документов.',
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
    eyebrow: 'Этап 0 · первичный осмотр',
    title: 'Выберите документы',
    instructions: [
      'Откройте карточку документа, чтобы рассмотреть его описание и состояние.',
      'Определите каким документам необходима реставрация, остальные отметьте как «Оставить».',
      'Когда отмечены все документы, нажмите «Перейти к реставрации».',
    ],
  },
  environment: {
    eyebrow: 'Этап 1 · подготовка среды',
    title: 'Настройте условия хранения',
    instructions: [
      'Для каждого документа выставьте температуру, влажность и освещение в указанном безопасном диапазоне.',
      'Выход за диапазон добавляет документу повреждение: деформацию, пятно или выцветание.',
      'Нажмите «Зафиксировать» для каждого документа. Повреждения от настроек перейдут в Этап 2.',
    ],
  },
};

export default function HelpGuide({ stage, stepIndex = 0, stepNumber = String(stepIndex + 1), isComplete = false }) {
  const [isOpen, setIsOpen] = useState(false);
  const positionClass = stage === 'environment' ? 'is-stage-one' : stage === 'selection' ? 'is-selection' : '';
  const content = stage === 'restoration'
    ? { eyebrow: isComplete ? 'Этап 2 · завершение' : `Этап 2 · этап ${stepNumber} из 5`, ...restorationGuides[stepIndex] }
    : generalGuides[stage];

  useEffect(() => {
    if (!isOpen) return undefined;
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') setIsOpen(false);
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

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
          <section className="help-guide-panel" id="help-guide-panel" role="dialog" aria-modal="true" aria-labelledby="help-guide-title">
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
