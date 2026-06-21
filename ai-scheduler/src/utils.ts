// src/utils.ts
import dayjs from 'dayjs';
import 'dayjs/locale/zh-cn';
import { BlockedSlot } from './types';

dayjs.locale('zh-cn');

/** 生成唯一 ID */
export function generateId(): string {
  return Date.now().toString(36) + Math.random().toString(36).substring(2, 9);
}

/** 格式化小时+分钟为 HH:mm */
export function formatTime(hour: number, minute: number = 0): string {
  return `${String(hour).padStart(2, '0')}:${String(minute).padStart(2, '0')}`;
}

/** 获取今天的日期字符串 */
export function getToday(): string {
  return dayjs().format('YYYY-MM-DD');
}

/** 中文友好的日期展示 */
export function getFriendlyDate(date: string): string {
  const d = dayjs(date).startOf('day');
  const today = dayjs().startOf('day');
  const diffDays = d.diff(today, 'day');
  if (diffDays === 0) return '今天';
  if (diffDays === 1) return '明天';
  if (diffDays === -1) return '昨天';
  return d.format('M月D日 dddd');
}

/** 判断某时段是否与占用时段冲突 */
export function isSlotBlocked(
  date: string,
  startHour: number,
  endHour: number,
  blockedSlots: BlockedSlot[]
): boolean {
  const dayOfWeek = dayjs(date).day();
  return blockedSlots.some(
    (slot) =>
      slot.daysOfWeek.includes(dayOfWeek) &&
      startHour < slot.endHour &&
      endHour > slot.startHour
  );
}

/** 获取某个日期中的可用时段 */
export function getAvailableSlots(
  date: string,
  blockedSlots: BlockedSlot[],
  minDurationMinutes: number = 30
): { start: string; end: string }[] {
  const dayOfWeek = dayjs(date).day();
  const relevantBlocks = blockedSlots
    .filter((s) => s.daysOfWeek.includes(dayOfWeek))
    .sort((a, b) => a.startHour - b.startHour);

  const available: { start: string; end: string }[] = [];
  let cursor = 7; // 默认 7:00 起床

  for (const block of relevantBlocks) {
    if (block.startHour - cursor >= minDurationMinutes / 60) {
      available.push({
        start: formatTime(cursor),
        end: formatTime(block.startHour),
      });
    }
    cursor = Math.max(cursor, block.endHour);
  }

  if (22 - cursor >= minDurationMinutes / 60) {
    available.push({ start: formatTime(cursor), end: '22:00' });
  }

  return available;
}

/** 获取周起始日期 */
export function getWeekStart(date: string): string {
  return dayjs(date).startOf('week').format('YYYY-MM-DD');
}

/** 获取周结束日期 */
export function getWeekEnd(date: string): string {
  return dayjs(date).endOf('week').format('YYYY-MM-DD');
}
