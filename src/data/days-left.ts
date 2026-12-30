import type { LifeHorizon, LifeState } from './types';
import { calendarDate, monthDays, offsetDay, validDayKey } from './calendar';
import { dayKey } from '../lib/format';

export const MAX_LIFESPAN_YEARS = 88;
export const MAX_BIRTHDAY_AGE = 90;

// Feb 29 anniversaries fall on Feb 28 in non-leap years. Dates stay local.
export function anniversary(date: string, years: number) {
  const source = calendarDate(date);
  const year = source.getFullYear() + years;
  const month = source.getMonth();
  const last = new Date(year, month + 1, 0, 12).getDate();
  return dayKey(new Date(year, month, Math.min(source.getDate(), last), 12));
}
export function birthdayFromParts(day: string, month: string, year: string) {
  if (!/^\d{1,2}$/.test(day) || !/^\d{1,2}$/.test(month) || !/^\d{4}$/.test(year)) return '';
  const date = `${year}-${month.padStart(2, '0')}-${day.padStart(2, '0')}`;
  return validDayKey(date) ? date : '';
}
export function horizonError(birthDate: string, years: number, today = dayKey()) {
  if (!validDayKey(birthDate))
    return 'Enter a real birthday using day, month, and four-digit year.';
  if (birthDate > today) return 'Your birthday cannot be in the future.';
  if (birthDate < anniversary(today, -MAX_BIRTHDAY_AGE))
    return 'For this view, enter a birthday within the last 90 years.';
  if (!Number.isInteger(years) || years < 1 || years > MAX_LIFESPAN_YEARS)
    return 'Choose a whole-number lifespan from 1 to 88 years.';
  return '';
}
export function validLifeHorizon(value: unknown): value is LifeHorizon {
  if (!value || typeof value !== 'object' || Array.isArray(value)) return false;
  const h = value as Partial<LifeHorizon>;
  return (
    typeof h.birthDate === 'string' &&
    typeof h.lifespanYears === 'number' &&
    validDayKey(h.configuredOn) &&
    // Validate against the recorded entry date, not a moving device clock/timezone.
    !horizonError(h.birthDate, h.lifespanYears, h.configuredOn)
  );
}
export function saveLifeHorizon(
  state: LifeState,
  birthDate: string,
  lifespanYears: number,
  name: string,
  today = dayKey(),
): LifeState {
  if (!validDayKey(today) || horizonError(birthDate, lifespanYears, today)) return state;
  return {
    ...state,
    profile: {
      ...state.profile,
      name: name.trim().slice(0, 100),
      lifeHorizon: { birthDate, lifespanYears, configuredOn: today },
    },
  };
}
export function horizonDay(horizon: LifeHorizon) {
  return anniversary(horizon.birthDate, horizon.lifespanYears);
}
export function horizonTimestamp(horizon: LifeHorizon) {
  const date = calendarDate(horizonDay(horizon));
  date.setHours(0, 0, 0, 0);
  return date.getTime();
}
export function timeLeft(horizon: LifeHorizon, now = Date.now()) {
  const remaining = Math.max(0, horizonTimestamp(horizon) - now);
  const seconds = Math.ceil(remaining / 1000);
  return {
    seconds,
    minutes: Math.floor(seconds / 60),
    hours: Math.floor(seconds / 3600),
    days: Math.floor(seconds / 86400),
    reached: remaining === 0,
  };
}
// UTC is used only to count civil-date ordinals, never to interpret birthdays as instants.
function ordinal(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  return Date.UTC(year, month - 1, day) / 86400000;
}
export function lifeProgress(horizon: LifeHorizon, today = dayKey()) {
  const daysLived = Math.max(0, ordinal(today) - ordinal(horizon.birthDate));
  const totalDays = ordinal(horizonDay(horizon)) - ordinal(horizon.birthDate);
  return { daysLived, totalDays, fraction: Math.min(1, daysLived / totalDays) };
}
// One position per civil date, from birth up to (but excluding) the horizon.
// The continuous grid can render a small window without building 32,000 date objects.
export function lifeDotRange(horizon: LifeHorizon, today = dayKey()) {
  const { totalDays, daysLived } = lifeProgress(horizon, today);
  const lived = Math.min(totalDays, daysLived);
  const todayIndex = today >= horizon.birthDate && today < horizonDay(horizon) ? daysLived : -1;
  return {
    totalDays,
    lived,
    todayIndex,
    remaining: totalDays - lived - (todayIndex >= 0 ? 1 : 0),
  };
}
export function horizonYears(horizon: LifeHorizon) {
  return {
    first: calendarDate(horizon.birthDate).getFullYear(),
    last: calendarDate(offsetDay(horizonDay(horizon), -1)).getFullYear(),
  };
}
export type LifeDotStatus = 'lived' | 'today' | 'remaining' | 'outside';
export function lifeDotStatus(horizon: LifeHorizon, date: string, today = dayKey()): LifeDotStatus {
  if (date < horizon.birthDate || date >= horizonDay(horizon)) return 'outside';
  return date < today ? 'lived' : date === today ? 'today' : 'remaining';
}
export function lifeYear(horizon: LifeHorizon, year: number, today = dayKey()) {
  const end = horizonDay(horizon);
  return Array.from({ length: 12 }, (_, month) =>
    monthDays(year, month)
      .filter((d): d is string => !!d)
      .map((date) => ({
        date,
        status: (date < horizon.birthDate || date >= end
          ? 'outside'
          : date < today
            ? 'lived'
            : date === today
              ? 'today'
              : 'remaining') as LifeDotStatus,
      })),
  );
}
// BACKEND: the registration/profile service should own this same birthday and
// chosen horizon. Validate the 90-year input window at entry, retain configuredOn
// through sync, and never treat the 88-year product cap as a mortality prediction.
