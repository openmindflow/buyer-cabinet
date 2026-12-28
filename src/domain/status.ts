import { eta, positions, rubles } from './format';
import { isMatched, shippingBatches, totalOf, type Order, type OrderItem } from './order';

/**
 * Обработка и оплата — две независимые шкалы.
 * Обработка отвечает на вопрос «что делают с моим заказом», оплата — «что с деньгами».
 */
export const STAGES = ['Заявка получена', 'Подбор товаров', 'Согласование', 'Сборка', 'Отгрузка'] as const;

export type StateId = 'received' | 'matching' | 'approval' | 'payment' | 'assembly' | 'shipping' | 'done';
export type Event = 'startMatching' | 'itemNotFound' | 'approve' | 'keepSearching' | 'pay' | 'shipFirst' | 'shipRest';
export type PaymentState = 'notDue' | 'due' | 'paid';
export type LineState = 'waiting' | 'offered' | 'notFound' | 'excluded' | 'shipped';

/** Разрешённые переходы. Чего здесь нет, того интерфейс сделать не даст. */
export const TRANSITIONS: Record<StateId, Partial<Record<Event, StateId>>> = {
  received: { startMatching: 'matching' },
  matching: { itemNotFound: 'approval' },
  approval: { approve: 'payment', keepSearching: 'matching' },
  payment: { pay: 'assembly' },
  assembly: { shipFirst: 'shipping' },
  shipping: { shipRest: 'done' },
  done: {},
};

export const STATE_IDS = Object.keys(TRANSITIONS) as StateId[];
/** Состояние, которое описывают учебные данные: 9 из 10 подобраны, счёт не оплачен. */
export const DATA_STATE: StateId = 'matching';

export const isStateId = (value: unknown): value is StateId => STATE_IDS.includes(value as StateId);
export const transition = (state: StateId, event: Event): StateId => TRANSITIONS[state][event] ?? state;

export type StageProgress = { name: string; progress: number; mark: 'done' | 'current' | 'waiting' | 'next' };
export type Line = { item: OrderItem; state: LineState };

export type OrderView = {
  id: StateId;
  /** Короткое имя состояния для переключателя. */
  label: string;
  title: string;
  now: string;
  next: string | null;
  action: 'decide' | 'pay' | null;
  stages: StageProgress[];
  payment: { state: PaymentState; title: string; text: string };
  lines: Line[];
  total: { kopecks: number | null; title: string; text: string; final: boolean };
  invoice: { available: boolean; text: string };
};

const names = (items: OrderItem[]) => items.map((i) => `«${i.clientName}»`).join(', ');

function stages(current: number, progress: number, waiting = false): StageProgress[] {
  return STAGES.map((name, i) => {
    if (i < current) return { name, progress: 1, mark: 'done' };
    if (i > current) return { name, progress: 0, mark: 'next' };
    return { name, progress, mark: waiting ? 'waiting' : progress === 1 ? 'done' : 'current' };
  });
}

/**
 * Тексты и цифры страницы для одного состояния.
 * Рассчитано на заявку с одной неподобранной позицией и двумя сроками отгрузки, как в учебных данных.
 */
export function viewOf(order: Order, id: StateId): OrderView {
  const { items } = order;
  const matched = items.filter(isMatched);
  const missing = items.filter((i) => !isMatched(i));
  const total = totalOf(items);
  const batches = shippingBatches(matched);
  const [first, ...rest] = batches;
  const restCount = rest.reduce((n, b) => n + b.items.length, 0);
  const schedule = (prefix: string) => batches.map((b) => `${positions(b.items.length)} — ${prefix}${eta(b.eta)}`).join('; ');

  const lines = (state: (item: OrderItem) => LineState): Line[] => items.map((item) => ({ item, state: state(item) }));
  const withMissing = (state: LineState) => lines((i) => (isMatched(i) ? 'offered' : state));

  const agreedTotal = {
    kopecks: total,
    title: `Итого за ${positions(matched.length)}`,
    text: `Сумма согласована и не изменится. Не входит в заказ: ${names(missing)}.`,
    final: true,
  };
  const agreedInvoice = { available: true, text: `В счёте ${positions(matched.length)}, сумма ${rubles(total)}` };
  const paid = { state: 'paid', title: 'Оплачено', text: `Получили ${rubles(total)}. Доплат нет.` } as const;

  switch (id) {
    case 'received':
      return {
        id,
        label: 'Заявка получена',
        title: 'Заявку получили, проверяем список',
        now: `В заявке ${positions(items.length)}. После проверки начнём подбор.`,
        next: 'Найдём товары у поставщиков и покажем здесь цены и сроки отгрузки.',
        action: null,
        stages: stages(0, 0.5),
        payment: { state: 'notDue', title: 'Платить пока не нужно', text: 'Счёт появится, когда подберём товары.' },
        lines: lines(() => 'waiting'),
        total: { kopecks: null, title: 'Итог', text: 'Посчитаем, когда подберём первые товары.', final: false },
        invoice: { available: false, text: 'Счёта пока нет' },
      };
    case 'matching':
      return {
        id,
        label: `Подбор: ${matched.length} из ${items.length}`,
        title: `Подобрали ${matched.length} из ${positions(items.length)}`,
        now: `Ищем у поставщиков последнюю: ${names(missing)}.`,
        next: 'Закончим подбор и попросим вас проверить состав и сумму.',
        action: null,
        stages: stages(1, matched.length / items.length),
        payment: {
          state: 'notDue',
          title: 'Платить пока не нужно',
          text: 'Счёт не оплачен. Дождитесь конца подбора: сумма может измениться.',
        },
        lines: withMissing('waiting'),
        total: {
          kopecks: total,
          title: `Итого за ${matched.length} из ${positions(items.length)}`,
          text: `Это не окончательная сумма. В неё не входит ${names(missing)}. Когда найдём товар, итог вырастет, и мы обновим счёт.`,
          final: false,
        },
        invoice: { available: true, text: `Предварительный: в нём ${matched.length} из ${positions(items.length)}` },
      };
    case 'approval':
      return {
        id,
        label: 'Нужно ваше решение',
        title: 'Проверьте заказ и решите, как быть с одной позицией',
        now: `Не нашли у поставщиков: ${names(missing)}. Остальные ${positions(matched.length)} подобрали.`,
        next: 'Подтвердите заказ — зафиксируем состав и сумму, и счёт можно будет оплатить. Попросите искать дальше — вернёмся к подбору.',
        action: 'decide',
        stages: stages(2, 0.5),
        payment: { state: 'notDue', title: 'Платить пока не нужно', text: 'Счёт не оплачен. Сначала подтвердите состав заказа.' },
        lines: withMissing('notFound'),
        total: {
          kopecks: total,
          title: `Итого за ${matched.length} из ${positions(items.length)}`,
          text: 'Подтвердите заказ без ненайденной позиции, и эта сумма станет окончательной.',
          final: false,
        },
        invoice: { available: true, text: `Предварительный, пока вы не подтвердили заказ: в нём ${matched.length} из ${positions(items.length)}` },
      };
    case 'payment':
      return {
        id,
        label: 'Ждём оплату',
        title: `Оплатите счёт на ${rubles(total)}`,
        now: `Заказ согласован: ${positions(matched.length)}. Скачайте счёт и оплатите его, после этого начнём сборку.`,
        next: `Сроки отгрузки: ${schedule('')}.`,
        action: 'pay',
        stages: stages(3, 0, true),
        payment: { state: 'due', title: 'Ждёт оплаты', text: `К оплате ${rubles(total)}. Срок отгрузки считаем со дня оплаты.` },
        lines: withMissing('excluded'),
        total: agreedTotal,
        invoice: agreedInvoice,
      };
    case 'assembly':
      return {
        id,
        label: 'Сборка',
        title: 'Оплату получили, собираем заказ',
        now: `Готовим к отгрузке ${positions(matched.length)}.`,
        next: `Отгрузим частями: ${schedule('через ')}.`,
        action: null,
        stages: stages(3, 0.5),
        payment: paid,
        lines: withMissing('excluded'),
        total: agreedTotal,
        invoice: agreedInvoice,
      };
    case 'shipping':
      return {
        id,
        label: `Отгружено ${first.items.length} из ${matched.length}`,
        title: `Отгрузили ${first.items.length} из ${positions(matched.length)}`,
        now: `Осталось отгрузить: ${names(rest.flatMap((b) => b.items))}.`,
        next: `Отгрузим оставшиеся ${positions(restCount)}. Срок: ${eta(rest[0].eta)}.`,
        action: null,
        stages: stages(4, first.items.length / matched.length),
        payment: paid,
        lines: lines((i) => (!isMatched(i) ? 'excluded' : first.items.includes(i) ? 'shipped' : 'offered')),
        total: agreedTotal,
        invoice: agreedInvoice,
      };
    case 'done':
      return {
        id,
        label: 'Отгружено полностью',
        title: 'Заказ отгружен полностью',
        now: `Отгрузили все ${positions(matched.length)}.`,
        next: null,
        action: null,
        stages: stages(4, 1),
        payment: paid,
        lines: withMissing('excluded').map((l) => (l.state === 'offered' ? { ...l, state: 'shipped' } : l)),
        total: agreedTotal,
        invoice: agreedInvoice,
      };
  }
}
