import { fallbackSchedule } from '../src/scheduler';

describe('fallbackSchedule', () => {
  it('generates items for each day in range', () => {
    const result = fallbackSchedule({
      userInput: '每天跑步30分钟',
      blockedSlots: [],
      startDate: '2026-06-22',
      endDate: '2026-06-24',
    });
    expect(result.length).toBe(3); // 22, 23, 24
    result.forEach((item) => {
      expect(item.title).toBe('跑步');
      expect(item.isAiGenerated).toBe(true);
    });
  });

  it('extracts hour-based duration', () => {
    const result = fallbackSchedule({
      userInput: '每天学习1小时',
      blockedSlots: [],
      startDate: '2026-06-22',
      endDate: '2026-06-22',
    });
    expect(result).toHaveLength(1);
  });

  it('skips days with no available slots', () => {
    // Block entire day
    const result = fallbackSchedule({
      userInput: '跑步30分钟',
      blockedSlots: [{ id: '1', name: '全天', startHour: 0, endHour: 24, daysOfWeek: [0,1,2,3,4,5,6] }],
      startDate: '2026-06-22',
      endDate: '2026-06-22',
    });
    expect(result).toHaveLength(0);
  });
});
