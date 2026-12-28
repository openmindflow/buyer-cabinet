import { DemoBar } from './components/DemoBar';
import { Items } from './components/Items';
import { Payer } from './components/Payer';
import { StatusPanel } from './components/StatusPanel';
import { Summary } from './components/Summary';
import { order } from './domain/order';
import { viewOf } from './domain/status';
import { useOrderState } from './useOrderState';

export function App() {
  const { state, searchRequested, show, send } = useOrderState();
  const view = viewOf(order, state);

  return (
    <>
      <DemoBar state={state} onChange={show} />
      <div className="page">
        <header className="page-head">
          <p className="page-kind">Кабинет покупателя</p>
          <h1>Заявка № {order.number}</h1>
          <p className="page-payer">{order.payer.name}</p>
        </header>
        <main className="layout">
          <StatusPanel view={view} searchRequested={searchRequested} send={send} />
          <Summary view={view} invoice={order.invoice} />
          <Items lines={view.lines} total={view.total} />
          <Payer payer={order.payer} />
        </main>
      </div>
    </>
  );
}
