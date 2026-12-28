import type { Order } from '../domain/order';

export function Payer({ payer }: { payer: Order['payer'] }) {
  const rows = [
    ['Плательщик', payer.name],
    ['ИНН', payer.inn],
    ['КПП', payer.kpp],
    ['Адрес', payer.address],
    ['Почта', payer.email],
  ];
  return (
    <section className="card payer" aria-labelledby="payer-title">
      <h2 id="payer-title">Реквизиты плательщика</h2>
      <dl>
        {rows.map(([name, value]) => (
          <div key={name}>
            <dt>{name}</dt>
            <dd>{value}</dd>
          </div>
        ))}
      </dl>
      <p className="fine">{payer.note}</p>
    </section>
  );
}
