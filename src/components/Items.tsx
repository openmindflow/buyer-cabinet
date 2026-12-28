import { eta, positions, rubles } from '../domain/format';
import { isMatched } from '../domain/order';
import type { Line, LineState, OrderView } from '../domain/status';

const EMPTY: Record<Exclude<LineState, 'offered' | 'shipped'>, { badge: string; text: string }> = {
  waiting: { badge: 'Ждёт подбора', text: 'Цена и срок появятся, когда подберём товар.' },
  notFound: { badge: 'Не нашли у поставщиков', text: 'Решить, что делать с позицией' },
  excluded: { badge: 'Не входит в заказ', text: 'Не нашли у поставщиков. В сумме и счёте этой позиции нет.' },
};

function Row({ line: { item, state } }: { line: Line }) {
  const quantity = `${item.quantity} ${item.unit}`;
  const asked = (
    <th scope="row" className="asked" role="rowheader">
      <span className="cell-label">В вашей заявке</span>
      {item.clientName}
    </th>
  );

  if ((state === 'offered' || state === 'shipped') && isMatched(item)) {
    return (
      <tr role="row">
        <td role="cell" className="num">{item.id}</td>
        {asked}
        <td role="cell" className="offer">
          <span className="cell-label">Предлагаем</span>
          {item.supplierName}
          <span className="sku">Артикул {item.supplierSku}</span>
        </td>
        <td role="cell" className="figure quantity"><span className="cell-label">Количество</span>{quantity}</td>
        <td role="cell" className="figure"><span className="cell-label">Цена за {item.unit}</span>{rubles(item.unitPriceKopecks)}</td>
        <td role="cell" className="figure line-total"><span className="cell-label">Сумма</span>{rubles(item.lineTotalKopecks)}</td>
        <td role="cell" className="eta">
          <span className="cell-label">Отгрузка</span>
          {state === 'shipped' ? <span className="badge ok">Отгружено</span> : item.shippingEta ? eta(item.shippingEta) : 'Срок уточняем'}
        </td>
      </tr>
    );
  }

  const empty = EMPTY[state as keyof typeof EMPTY];
  return (
    <tr role="row" className={`empty ${state}`}>
      <td role="cell" className="num">{item.id}</td>
      {asked}
      <td role="cell" className="offer">
        <span className="cell-label">Предлагаем</span>
        <span className="badge">{empty.badge}</span>
      </td>
      <td role="cell" className="figure quantity"><span className="cell-label">Количество</span>{quantity}</td>
      <td role="cell" colSpan={3} className="empty-text">
        {state === 'notFound' ? <a href="#status">{empty.text}</a> : empty.text}
      </td>
    </tr>
  );
}

export function Items({ lines, total }: { lines: Line[]; total: OrderView['total'] }) {
  return (
    <section className="card items" aria-labelledby="items-title">
      <div className="items-head">
        <h2 id="items-title">Товары</h2>
        <p>
          В заявке {positions(lines.length)}.
          {total.kopecks !== null && ' Серым — как назвали вы, тёмным — что предлагает поставщик.'}
        </p>
      </div>
      <table role="table">
        <thead role="rowgroup">
          <tr role="row">
            <th role="columnheader" scope="col">№</th>
            <th role="columnheader" scope="col">В вашей заявке</th>
            <th role="columnheader" scope="col">Предлагаем</th>
            <th role="columnheader" scope="col" className="figure">Кол-во</th>
            <th role="columnheader" scope="col" className="figure">Цена</th>
            <th role="columnheader" scope="col" className="figure">Сумма</th>
            <th role="columnheader" scope="col">Отгрузка</th>
          </tr>
        </thead>
        <tbody role="rowgroup">
          {lines.map((line) => (
            <Row key={line.item.id} line={line} />
          ))}
        </tbody>
        {total.kopecks !== null && (
          <tfoot role="rowgroup">
            <tr role="row">
              <th role="rowheader" scope="row" colSpan={5}>{total.title}</th>
              <td role="cell" className="figure line-total">{rubles(total.kopecks)}</td>
              <td role="cell">{total.final ? '' : 'Может измениться'}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </section>
  );
}
