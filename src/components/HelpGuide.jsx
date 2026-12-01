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
    title: 'Сухая очистка',
    instructions: [
      'Выберите инструмент и нажмите на метку: красные точки — повреждения, полученные из-за настроек на Этапе 1.',
      'Кисть убирает пыль, ластик — загрязнение, скальпель — жёсткий нарост.',
      'Ошибка подсветит выбранное повреждение красным, правильная обработка — зелёным.',
    ],
  },
  {
    title: 'Восстановление бумаги',
    instructions: [
      'Перетащите инструмент на метку или выберите его нажатием. Красные точки — повреждения, полученные из-за настроек на Этапе 1.',
      'Салфетка размягчает клей, скальпель снимает размоченный клей, щипцы удаляют нитки.',
      'Японская бумага восстанавливает разрывы и утраты. Для документа №5 используется сухая обработка, поэтому повреждения «засохший клей» у него нет.',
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
      'Сравните его с исходной фотографией и проверьте список оставшихся дефектов.',
      'Читаемость текста учитывает устранённые повреждения и штраф за вторичные дефекты.',
    ],
  },
   {
    title: 'Сравнение и оценка',
    instructions: [
      'Полнота текста показывает долю устранённых текстовых дефектов.',
      'Прочность зависит от аккуратности действий, а показатель вторичных повреждений учитывает ошибки Этапа 1 и реставрации.',
      'Итоговые очки умножаются на коэффициент категории: массовый — 1,0, ценный — 1,2, ОЦД — 1,5.',
    ],
  },
];

const generalGuides = {
  selection: {
    eyebrow: 'Этап 0 · первичный осмотр',
    title: 'Выберите документы',
    instructions: [
      'Откройте карточку документа, чтобы рассмотреть его описание и состояние.',
      'Для реставрации выберите документы №2 и №5, остальные отметьте как «Оставить».',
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

export default function HelpGuide({ stage, stepIndex = 0 }) {
  const [isOpen, setIsOpen] = useState(false);
  const positionClass = stage === 'environment' ? 'is-stage-one' : stage === 'selection' ? 'is-selection' : '';
  const content = stage === 'restoration'
    ? { eyebrow: stepIndex === 5 ? 'Этап 2 · завершение' : `Этап 2 · шаг ${stepIndex + 1} из 5`, ...restorationGuides[stepIndex] }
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
            <p className="eyebrow">{content.eyebrow}</p>
            <h2 id="help-guide-title">{content.title}</h2>
            <ol>
              {content.instructions.map((instruction) => <li key={instruction}>{instruction}</li>)}
            </ol>
          </section>
        </div>
      )}
    </>
  );
}
