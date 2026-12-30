import type { Entry, LifeState } from './types';
import { calendarDate } from './calendar';
import { dayKey } from '../lib/format';

// Aggregate existing local logs. BACKEND: use the same device-local month boundaries
// and currency minor units when replacing this with a monthly summary endpoint.
export function moneyMonth(entries: Entry[], today: string, offset = 0) {
  const anchor = calendarDate(today);
  const start = new Date(anchor.getFullYear(), anchor.getMonth() + offset, 1);
  const end = new Date(start.getFullYear(), start.getMonth() + 1, 1);
  const transactions = entries
    .filter((entry) => {
      if (entry.kind !== 'expense' && entry.kind !== 'income') return false;
      const at = new Date(entry.at);
      return at >= start && at < end;
    })
    .sort((a, b) => new Date(b.at).getTime() - new Date(a.at).getTime());
  const days = Array.from(
    { length: new Date(end.getFullYear(), end.getMonth(), 0).getDate() },
    (_, index) => ({
      date: dayKey(new Date(start.getFullYear(), start.getMonth(), index + 1)),
      amount: 0,
    }),
  );
  const categoryTotals = new Map<string, number>();
  let incomeCents = 0;
  let spentCents = 0;
  for (const entry of transactions) {
    const cents = Math.round((entry.amount || 0) * 100);
    if (entry.kind === 'income') incomeCents += cents;
    else {
      spentCents += cents;
      const category = entry.category?.trim() || 'Other';
      categoryTotals.set(category, (categoryTotals.get(category) || 0) + cents);
      days[new Date(entry.at).getDate() - 1].amount += cents;
    }
  }
  return {
    start,
    transactions,
    income: incomeCents / 100,
    spent: spentCents / 100,
    net: (incomeCents - spentCents) / 100,
    days: days.map((day) => ({ ...day, amount: day.amount / 100 })),
    categories: [...categoryTotals]
      .map(([name, cents]) => ({ name, amount: cents / 100 }))
      .sort((a, b) => b.amount - a.amount || a.name.localeCompare(b.name)),
  };
}

export function moneyAmount(amount: number, currency: LifeState['profile']['currency']) {
  const cents = Math.round(amount * 100);
  return new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency,
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(cents / 100);
}

export function monthlyBudgetError(value: string) {
  if (!value.trim() || !/^\d+(\.\d{1,2})?$/.test(value.trim()) || !Number.isFinite(Number(value)))
    return 'Enter an amount of zero or more, with up to two decimal places.';
  return '';
}
