import type { StageProgress } from '../domain/status';

const NOTE = { done: 'Готово', current: 'Сейчас', waiting: 'Начнём после оплаты', next: '' } as const;

/** Этапы обработки как трубопровод: участок заполнен настолько, насколько этап пройден. */
export function Pipeline({ stages }: { stages: StageProgress[] }) {
  return (
    <ol className="pipeline" aria-label="Этапы обработки заявки">
      {stages.map(({ name, progress, mark }) => (
        <li key={name} className={`stage ${mark}`} aria-current={mark === 'current' || mark === 'waiting' ? 'step' : undefined}>
          <span className="pipe" aria-hidden="true">
            <span className="flow" style={{ '--fill': progress } as React.CSSProperties} />
          </span>
          <span className="stage-name">{name}</span>
          <span className="stage-note">{NOTE[mark]}</span>
        </li>
      ))}
    </ol>
  );
}
