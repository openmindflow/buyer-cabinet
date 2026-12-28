import { order } from '../domain/order';
import { DATA_STATE, STATE_IDS, viewOf, type StateId } from '../domain/status';

type Props = { state: StateId; onChange: (state: StateId) => void };

/** Инструмент для проверяющего. Покупатель в настоящем кабинете его не видит. */
export function DemoBar({ state, onChange }: Props) {
  const index = STATE_IDS.indexOf(state);
  return (
    <aside className="demo" aria-label="Переключатель состояний прототипа">
      <p className="demo-text">
        <b>Прототип.</b> Переключайте состояния и смотрите, что увидит покупатель
      </p>
      <div className="demo-controls">
        <button type="button" onClick={() => onChange(STATE_IDS[index - 1])} disabled={index === 0} aria-label="Предыдущее состояние">
          ←
        </button>
        <select value={state} onChange={(e) => onChange(e.target.value as StateId)} aria-label="Состояние заявки">
          {STATE_IDS.map((id, i) => (
            <option key={id} value={id}>
              {i + 1}. {viewOf(order, id).label}
              {id === DATA_STATE ? ' (учебные данные)' : ''}
            </option>
          ))}
        </select>
        <button
          type="button"
          onClick={() => onChange(STATE_IDS[index + 1])}
          disabled={index === STATE_IDS.length - 1}
          aria-label="Следующее состояние"
        >
          →
        </button>
      </div>
    </aside>
  );
}
