const NBSP = '\u00a0';

/** Деньги храним в копейках целым числом; копейки показываем, только если они есть. */
export function rubles(kopecks: number): string {
  const hasKopecks = kopecks % 100 !== 0;
  const text = new Intl.NumberFormat('ru-RU', {
    minimumFractionDigits: hasKopecks ? 2 : 0,
    maximumFractionDigits: 2,
  }).format(kopecks / 100);
  return `${text.replace(/\s/g, NBSP)}${NBSP}₽`;
}

/** plural(9, 'позиция', 'позиции', 'позиций') → «9 позиций» */
export function plural(n: number, one: string, few: string, many: string): string {
  const form = { one, few, many, zero: many, two: few, other: many }[new Intl.PluralRules('ru').select(n)];
  return `${n}${NBSP}${form}`;
}

export const positions = (n: number) => plural(n, 'позиция', 'позиции', 'позиций');

/** «2-3 рабочих дня после оплаты» → «2–3 рабочих дня после оплаты». Знак U+2060 не даёт разорвать диапазон между строками. */
export const eta = (text: string) => text.replace(/(\d)-(\d)/g, '$1\u2060–\u2060$2');
