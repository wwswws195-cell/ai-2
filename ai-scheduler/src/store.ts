// src/store.ts
import { create } from 'zustand';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { ScheduleItem, BlockedSlot } from './types';

const STORAGE_KEY = 'ai-scheduler-data';

interface AppState {
  // 数据
  scheduleItems: ScheduleItem[];
  blockedSlots: BlockedSlot[];
  apiKey: string;
  _hydrated: boolean;

  // 初始化
  hydrate: () => Promise<void>;

  // 设置
  setApiKey: (key: string) => void;
  addBlockedSlot: (slot: BlockedSlot) => void;
  removeBlockedSlot: (id: string) => void;

  // 日程
  addScheduleItems: (items: ScheduleItem[]) => void;
  removeScheduleItem: (id: string) => void;
  clearAiItems: () => void;

  // 查询
  getItemsForDate: (date: string) => ScheduleItem[];
  getItemsForDateRange: (start: string, end: string) => Record<string, ScheduleItem[]>;

  // 内部
  _persist: () => Promise<void>;
}

export const useStore = create<AppState>((set, get) => ({
  scheduleItems: [],
  blockedSlots: [],
  apiKey: '',
  _hydrated: false,

  hydrate: async () => {
    try {
      const raw = await AsyncStorage.getItem(STORAGE_KEY);
      if (raw) {
        const data = JSON.parse(raw);
        set({
          scheduleItems: data.scheduleItems || [],
          blockedSlots: data.blockedSlots || [],
          apiKey: data.apiKey || '',
          _hydrated: true,
        });
      } else {
        set({ _hydrated: true });
      }
    } catch (e) {
      console.error('数据加载失败:', e);
      set({ _hydrated: true });
    }
  },

  setApiKey: (apiKey: string) => {
    set({ apiKey });
    get()._persist();
  },

  addBlockedSlot: (slot: BlockedSlot) => {
    set((s) => ({ blockedSlots: [...s.blockedSlots, slot] }));
    get()._persist();
  },

  removeBlockedSlot: (id: string) => {
    set((s) => ({ blockedSlots: s.blockedSlots.filter((b) => b.id !== id) }));
    get()._persist();
  },

  addScheduleItems: (items: ScheduleItem[]) => {
    set((s) => ({ scheduleItems: [...s.scheduleItems, ...items] }));
    get()._persist();
  },

  removeScheduleItem: (id: string) => {
    set((s) => ({ scheduleItems: s.scheduleItems.filter((i) => i.id !== id) }));
    get()._persist();
  },

  clearAiItems: () => {
    set((s) => ({ scheduleItems: s.scheduleItems.filter((i) => !i.isAiGenerated) }));
    get()._persist();
  },

  getItemsForDate: (date: string) => {
    return get()
      .scheduleItems.filter((i) => i.date === date)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  },

  getItemsForDateRange: (start: string, end: string) => {
    const items = get().scheduleItems.filter((i) => i.date >= start && i.date <= end);
    const grouped: Record<string, ScheduleItem[]> = {};
    items.forEach((i) => {
      if (!grouped[i.date]) grouped[i.date] = [];
      grouped[i.date].push(i);
    });
    Object.values(grouped).forEach((dayItems) => {
      dayItems.sort((a, b) => a.startTime.localeCompare(b.startTime));
    });
    return grouped;
  },

  _persist: async () => {
    const { scheduleItems, blockedSlots, apiKey } = get();
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify({ scheduleItems, blockedSlots, apiKey }));
    } catch (e) {
      console.error('数据保存失败:', e);
    }
  },
}));
