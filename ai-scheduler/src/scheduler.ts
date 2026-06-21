// src/scheduler.ts
import { ScheduleItem, BlockedSlot, GenerateParams } from './types';
import { generateId, getAvailableSlots } from './utils';
import dayjs from 'dayjs';

interface FallbackParams {
  userInput: string;
  blockedSlots: BlockedSlot[];
  startDate: string;
  endDate: string;
}

export function fallbackSchedule(params: FallbackParams): ScheduleItem[] {
  const { userInput, blockedSlots, startDate, endDate } = params;

  // 从输入中提取时长
  let durationMinutes = 30;
  const hourMatch = userInput.match(/(\d+)\s*(小时|小时半|个半小时|h|H)/);
  const minMatch = userInput.match(/(\d+)\s*(分钟|分|min|m)/);
  if (hourMatch) durationMinutes = parseInt(hourMatch[1]) * 60;
  if (minMatch) durationMinutes = parseInt(minMatch[1]);

  // 从输入中提取活动名
  const activityPatterns = ['跑步', '健身', '阅读', '学习', '写作', '冥想', '瑜伽', '游泳', '散步', '练习', '工作', '打扫', '做饭', '购物', '开会', '休息'];
  let activity = '日程';
  for (const p of activityPatterns) {
    if (userInput.includes(p)) { activity = p; break; }
  }

  // 计算结束时间
  function addMinutes(time: string, mins: number): string {
    const [h, m] = time.split(':').map(Number);
    const total = h * 60 + m + mins;
    const nh = Math.floor(total / 60) % 24;
    const nm = total % 60;
    return `${String(nh).padStart(2, '0')}:${String(nm).padStart(2, '0')}`;
  }

  const items: ScheduleItem[] = [];
  let current = dayjs(startDate);
  const end = dayjs(endDate);

  while (current.isBefore(end) || current.isSame(end, 'day')) {
    const date = current.format('YYYY-MM-DD');
    const available = getAvailableSlots(date, blockedSlots, durationMinutes);

    if (available.length > 0) {
      const slot = available.find((s) => s.start < '12:00') || available[0];
      items.push({
        id: generateId(),
        title: activity,
        description: userInput,
        startTime: slot.start,
        endTime: addMinutes(slot.start, durationMinutes),
        date,
        isAiGenerated: true,
      });
    }

    current = current.add(1, 'day');
  }

  return items;
}
