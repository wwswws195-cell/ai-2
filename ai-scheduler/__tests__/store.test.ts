// __tests__/store.test.ts
import { useStore } from '../src/store';

// Mock AsyncStorage
jest.mock('@react-native-async-storage/async-storage', () => ({
  setItem: jest.fn(() => Promise.resolve()),
  getItem: jest.fn(() => Promise.resolve(null)),
}));

describe('useStore', () => {
  beforeEach(() => {
    useStore.setState({
      scheduleItems: [],
      blockedSlots: [],
      apiKey: '',
      _hydrated: true,
    });
  });

  describe('scheduleItems', () => {
    it('adds schedule items', () => {
      const item = {
        id: '1', title: '晨跑', description: 'test',
        startTime: '07:00', endTime: '07:30', date: '2026-06-22', isAiGenerated: true,
      };
      useStore.getState().addScheduleItems([item]);
      expect(useStore.getState().scheduleItems).toHaveLength(1);
    });

    it('removes schedule item', () => {
      const item = { id: '1', title: '晨跑', description: 'test', startTime: '07:00', endTime: '07:30', date: '2026-06-22', isAiGenerated: true };
      useStore.getState().addScheduleItems([item]);
      useStore.getState().removeScheduleItem('1');
      expect(useStore.getState().scheduleItems).toHaveLength(0);
    });

    it('getItemsForDate filters correctly', () => {
      const items = [
        { id: '1', title: 'A', description: '', startTime: '08:00', endTime: '09:00', date: '2026-06-22', isAiGenerated: true },
        { id: '2', title: 'B', description: '', startTime: '07:00', endTime: '08:00', date: '2026-06-22', isAiGenerated: true },
        { id: '3', title: 'C', description: '', startTime: '09:00', endTime: '10:00', date: '2026-06-23', isAiGenerated: true },
      ];
      useStore.getState().addScheduleItems(items);
      const result = useStore.getState().getItemsForDate('2026-06-22');
      expect(result).toHaveLength(2);
      expect(result[0].id).toBe('2'); // sorted by startTime
      expect(result[1].id).toBe('1');
    });

    it('getItemsForDateRange groups by date', () => {
      const items = [
        { id: '1', title: 'A', description: '', startTime: '08:00', endTime: '09:00', date: '2026-06-22', isAiGenerated: true },
        { id: '2', title: 'B', description: '', startTime: '09:00', endTime: '10:00', date: '2026-06-23', isAiGenerated: true },
      ];
      useStore.getState().addScheduleItems(items);
      const result = useStore.getState().getItemsForDateRange('2026-06-22', '2026-06-23');
      expect(Object.keys(result)).toHaveLength(2);
      expect(result['2026-06-22']).toHaveLength(1);
      expect(result['2026-06-23']).toHaveLength(1);
    });
  });

  describe('blockedSlots', () => {
    it('adds and removes blocked slots', () => {
      const slot = { id: '1', name: '上班', startHour: 9, endHour: 18, daysOfWeek: [1,2,3,4,5] };
      useStore.getState().addBlockedSlot(slot);
      expect(useStore.getState().blockedSlots).toHaveLength(1);
      useStore.getState().removeBlockedSlot('1');
      expect(useStore.getState().blockedSlots).toHaveLength(0);
    });
  });

  it('setApiKey updates apiKey', () => {
    useStore.getState().setApiKey('sk-test-123');
    expect(useStore.getState().apiKey).toBe('sk-test-123');
  });
});
