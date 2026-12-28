import { rubles } from '../domain/format';
import type { Order } from '../domain/order';
import type { OrderView } from '../domain/status';
import { InvoiceLink } from './InvoiceLink';

type Props = { view: OrderView; invoice: Order['invoice'] };

export function Summary({ view: { total, payment, invoice: bill }, invoice }: Props) {
  return (
    <section className="card summary" aria-label="Сумма, оплата и счёт">
      <div>
        <h2>{total.title}</h2>
        {total.kopecks !== null && <p className="sum">{rubles(total.kopecks)}</p>}
        <p className={total.final ? 'note' : 'note open'}>{total.text}</p>
      </div>
      <div>
        <h2>Оплата</h2>
        <p className={`payment ${payment.state}`}>{payment.title}</p>
        <p className="note">{payment.text}</p>
      </div>
      <div>
        <h2>Счёт{bill.available ? ` № ${invoice.number}` : ''}</h2>
        <p className="note">{bill.text}</p>
        {bill.available && (
          <>
            <InvoiceLink number={invoice.number} />
            <p className="fine">{invoice.note}</p>
          </>
        )}
      </div>
    </section>
  );
}
