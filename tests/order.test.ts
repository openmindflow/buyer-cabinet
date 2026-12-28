import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { eta, plural, rubles } from '../src/domain/format';
import { isMatched, order, shippingBatches, totalOf } from '../src/domain/order';

describe('данные заявки', () => {
  it('10 позиций: 9 подобраны, одна ждёт подбора', () => {
    expect(order.items).toHaveLength(10);
    expect(order.items.filter(isMatched)).toHaveLength(9);
    expect(order.items.filter((i) => !isMatched(i)).map((i) => i.clientName)).toEqual(['Тройник DN160/110 45°']);
  });

  it('цена × количество = сумма строки, а сумма строк = 131 786 ₽', () => {
    for (const item of order.items.filter(isMatched)) {
      expect(item.unitPriceKopecks * item.quantity).toBe(item.lineTotalKopecks);
    }
    expect(totalOf(order.items)).toBe(order.totalKopecks);
    expect(rubles(totalOf(order.items))).toBe('131\u00a0786\u00a0₽');
  });

  it('позиция без цены не попадает в итог даже со статусом matched', () => {
    const broken = { ...order.items[0], unitPriceKopecks: null, lineTotalKopecks: null };
    expect(isMatched(broken)).toBe(false);
    expect(totalOf([broken])).toBe(0);
  });

  it('две партии отгрузки: 7 позиций и 2 позиции', () => {
    expect(shippingBatches(order.items).map((b) => b.items.length)).toEqual([7, 2]);
  });

  it('счёт — настоящий PDF', () => {
    expect(readFileSync('public/invoice-demo.pdf').subarray(0, 5).toString()).toBe('%PDF-');
  });
});

describe('формат', () => {
  it('показывает копейки, только если они есть', () => {
    expect(rubles(90500)).toBe('905\u00a0₽');
    expect(rubles(90550)).toBe('905,50\u00a0₽');
  });
  it('склоняет и ставит тире в диапазоне', () => {
    expect([1, 2, 5, 11, 21].map((n) => plural(n, 'позиция', 'позиции', 'позиций').replace('\u00a0', ' '))).toEqual([
      '1 позиция', '2 позиции', '5 позиций', '11 позиций', '21 позиция',
    ]);
    expect(eta('2-3 рабочих дня после оплаты')).toBe('2\u2060–\u20603 рабочих дня после оплаты');
  });
});
