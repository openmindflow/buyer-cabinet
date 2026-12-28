import raw from '../data/order.json';

export type OrderItem = {
  id: number;
  clientName: string;
  supplierName: string | null;
  supplierSku: string | null;
  quantity: number;
  unit: string;
  unitPriceKopecks: number | null;
  lineTotalKopecks: number | null;
  shippingEta: string | null;
  status: 'matched' | 'pending';
};

export type Order = {
  number: string;
  totalKopecks: number;
  payer: { name: string; inn: string; kpp: string; address: string; email: string; note: string };
  invoice: { number: string; note: string };
  items: OrderItem[];
};

/** Учебная заявка в том виде, в каком её отдала бы учётная система. */
export const order = raw as Order;

export type MatchedItem = OrderItem & {
  supplierName: string;
  unitPriceKopecks: number;
  lineTotalKopecks: number;
};

/** «Подобрано» — только когда есть и товар, и цена, и сумма. Нет цены — это не ноль, а отсутствие предложения. */
export const isMatched = (item: OrderItem): item is MatchedItem =>
  item.status === 'matched' &&
  item.supplierName !== null &&
  item.unitPriceKopecks !== null &&
  item.lineTotalKopecks !== null;

/** Итог считаем по строкам, а не берём готовым: расхождение с totalKopecks поймает тест. */
export const totalOf = (items: OrderItem[]): number =>
  items.filter(isMatched).reduce((sum, item) => sum + item.lineTotalKopecks, 0);

export type ShippingBatch = { eta: string; items: OrderItem[] };

/** Позиции с одинаковым сроком уезжают вместе. Порядок партий — как в заявке. */
export function shippingBatches(items: OrderItem[]): ShippingBatch[] {
  const batches: ShippingBatch[] = [];
  for (const item of items) {
    if (!item.shippingEta) continue;
    const batch = batches.find((b) => b.eta === item.shippingEta);
    if (batch) batch.items.push(item);
    else batches.push({ eta: item.shippingEta, items: [item] });
  }
  return batches;
}
