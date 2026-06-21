// __tests__/utils.test.ts
import { formatTime, generateId, getFriendlyDate, isSlotBlocked, getAvailableSlots } from '../src/utils';
import dayjs from 'dayjs';

describe('formatTime', () => {
  it('formats single digit hour and minute', () => {
    expect(formatTime(7, 5)).toBe('07:05');
  });
  it('formats double digit hour', () => {
    expect(formatTime(14, 30)).toBe('14:30');
  });
});

describe('generateId', () => {
  it('returns non-empty string', () => {
    expect(generateId().length).toBeGreaterThan(0);
  });
  it('returns unique values', () => {
    const ids = new Set(Array.from({ length: 100 }, () => generateId()));
    expect(ids.size).toBe(100);
  });
});

describe('getFriendlyDate', () => {
  it('returns 今天 for today', () => {
    const today = dayjs().format('YYYY-MM-DD');
    expect(getFriendlyDate(today)).toBe('今天');
  });
});

describe('isSlotBlocked', () => {
  const blocked = [{ id: '1', name: '上班', startHour: 9, endHour: 18, daysOfWeek: [1,2,3,4,5] }];

  it('blocks during work hours on Monday', () => {
    // 2026-06-22 is a Monday
    expect(isSlotBlocked('2026-06-22', 10, 11, blocked)).toBe(true);
  });

  it('does not block on Sunday', () => {
    // 2026-06-21 is a Sunday
    expect(isSlotBlocked('2026-06-21', 10, 11, blocked)).toBe(false);
  });

  it('does not block outside work hours', () => {
    expect(isSlotBlocked('2026-06-22', 7, 8, blocked)).toBe(false);
    expect(isSlotBlocked('2026-06-22', 18, 19, blocked)).toBe(false);
  });
});

describe('getAvailableSlots', () => {
  const blocked = [{ id: '1', name: '上班', startHour: 9, endHour: 18, daysOfWeek: [1] }];

  it('returns morning and evening slots for workday', () => {
    const slots = getAvailableSlots('2026-06-22', blocked); // Monday
    expect(slots.length).toBe(2);
    expect(slots[0]).toEqual({ start: '07:00', end: '09:00' });
    expect(slots[1]).toEqual({ start: '18:00', end: '22:00' });
  });
});
