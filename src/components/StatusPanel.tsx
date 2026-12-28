import { positions } from '../domain/format';
import { order } from '../domain/order';
import type { Event, OrderView } from '../domain/status';
import { InvoiceLink } from './InvoiceLink';
import { Pipeline } from './Pipeline';

type Props = { view: OrderView; searchRequested: boolean; send: (event: Event) => void };

export function StatusPanel({ view, searchRequested, send }: Props) {
  const offered = view.lines.filter((line) => line.state === 'offered').length;
  return (
    <section id="status" className={view.action ? 'card status needs-action' : 'card status'} aria-labelledby="status-title">
      <div aria-live="polite">
        <p className="status-flag">{view.action ? 'Нужно ваше действие' : 'От вас ничего не требуется'}</p>
        <h2 id="status-title">{view.title}</h2>
        <p className="status-now">{view.now}</p>
        {searchRequested && <p className="status-reply">Приняли вашу просьбу, продолжаем искать.</p>}
      </div>

      {view.action === 'decide' && (
        <div className="actions">
          <button type="button" className="button primary" onClick={() => send('approve')}>
            Подтвердить {positions(offered)}
          </button>
          <button type="button" className="button" onClick={() => send('keepSearching')}>
            Попросить искать дальше
          </button>
        </div>
      )}
      {view.action === 'pay' && (
        <div className="actions">
          <InvoiceLink number={order.invoice.number} primary />
        </div>
      )}

      <Pipeline stages={view.stages} />

      {view.next && (
        <p className="status-next">
          <b>Что дальше.</b> {view.next}
        </p>
      )}
    </section>
  );
}
