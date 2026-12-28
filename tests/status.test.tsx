import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it } from 'vitest';
import { Items } from '../src/components/Items';
import { order } from '../src/domain/order';
import { DATA_STATE, STATE_IDS, isStateId, transition, viewOf } from '../src/domain/status';

const view = (id: Parameters<typeof viewOf>[1]) => viewOf(order, id);

describe('переходы', () => {
  it('путь от заявки до отгрузки', () => {
    const path = (['startMatching', 'itemNotFound', 'approve', 'pay', 'shipFirst', 'shipRest'] as const).reduce(
      (seen, event) => [...seen, transition(seen[seen.length - 1], event)],
      [STATE_IDS[0]],
    );
    expect(path).toEqual(STATE_IDS);
  });
  it('можно вернуться к подбору, но нельзя оплатить несогласованный заказ', () => {
    expect(transition('approval', 'keepSearching')).toBe('matching');
    expect(transition('matching', 'pay')).toBe('matching');
    expect(transition('approval', 'pay')).toBe('approval');
  });
  it('чужое значение из адреса не проходит', () => {
    expect(isStateId('paid')).toBe(false);
    expect(isStateId('toString')).toBe(false);
    expect(isStateId(null)).toBe(false);
  });
});

describe('что видит покупатель', () => {
  it('учебные данные: подбор 9 из 10, не оплачено, действий нет', () => {
    const v = view(DATA_STATE);
    expect(v.title).toBe('Подобрали 9 из 10\u00a0позиций');
    expect(v.stages.map((s) => s.mark)).toEqual(['done', 'current', 'next', 'next', 'next']);
    expect(v.stages[1].progress).toBe(0.9);
    expect(v.payment.state).toBe('notDue');
    expect(v.action).toBeNull();
    expect(v.total).toMatchObject({ kopecks: 13178600, final: false });
  });
  it('действие нужно ровно в двух состояниях', () => {
    expect(STATE_IDS.filter((id) => view(id).action)).toEqual(['approval', 'payment']);
  });
  it('сборка не начинается до оплаты', () => {
    expect(view('payment').stages[3]).toMatchObject({ progress: 0, mark: 'waiting' });
    expect(view('assembly').payment.state).toBe('paid');
  });
  it('сумма одна и та же во всех состояниях, где она есть: счёт к ней приложен один', () => {
    const sums = STATE_IDS.map((id) => view(id).total.kopecks).filter((k) => k !== null);
    expect(new Set(sums)).toEqual(new Set([13178600]));
  });
  it('частичная отгрузка: 7 отгружены, 2 ждут, 1 не в заказе', () => {
    const count = (state: string) => view('shipping').lines.filter((l) => l.state === state).length;
    expect([count('shipped'), count('offered'), count('excluded')]).toEqual([7, 2, 1]);
  });
});

describe('таблица товаров', () => {
  it('неподобранная позиция не показывает ноль', () => {
    for (const id of STATE_IDS) {
      const v = view(id);
      const html = renderToStaticMarkup(<Items lines={v.lines} total={v.total} />);
      expect(html).not.toMatch(/>0\s*₽/);
      expect(html).toContain('Тройник DN160/110 45°');
    }
  });
  it('до подбора нет ни цен, ни итога', () => {
    const v = view('received');
    expect(renderToStaticMarkup(<Items lines={v.lines} total={v.total} />)).not.toContain('₽');
  });
});
