# AI日程计划表 App — 实现计划

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 构建一款个人日程管理 Android App，用户输入自然语言需求，AI 自动生成合理日程并展示在日历/列表视图中

**Architecture:** Expo (React Native) + TypeScript 单页应用，Zustand 管理状态 + AsyncStorage 本地持久化，Claude API 直连做 AI 日程生成，expo-router 文件路由 + 底部 Tab 导航

**Tech Stack:** Expo SDK 54, React Native, TypeScript, Zustand, AsyncStorage, react-native-calendars, dayjs, expo-router

## Global Constraints

- 平台: Android (Expo managed workflow)
- 语言: 简体中文 UI
- 无后端服务器，数据全本地存储
- Claude API 直连（用户需提供 API Key）
- 离线时降级为本地简单排布
- 不包含通知推送、用户登录、云同步

---

### Task 1: 项目脚手架与依赖安装

**Files:**
- Create: `E:/claude/ai-scheduler/` (project root)
- Create: `E:/claude/ai-scheduler/package.json`
- Create: `E:/claude/ai-scheduler/tsconfig.json`
- Create: `E:/claude/ai-scheduler/app.json`
- Create: `E:/claude/ai-scheduler/jest.config.js`
- Create: `E:/claude/ai-scheduler/babel.config.js`

**Produces:** 可启动的空白 Expo 项目

- [ ] **Step 1: 创建 Expo 项目**

```bash
cd E:/claude && npx create-expo-app@latest ai-scheduler --template blank-typescript
```

- [ ] **Step 2: 安装核心依赖**

```bash
cd E:/claude/ai-scheduler && npx expo install expo-router expo-status-bar react-native-safe-area-context react-native-screens @react-native-async-storage/async-storage zustand dayjs uuid react-native-calendars @expo/vector-icons
```

- [ ] **Step 3: 安装开发依赖**

```bash
cd E:/claude/ai-scheduler && npm install --save-dev @types/uuid jest @types/jest jest-expo ts-jest
```

- [ ] **Step 4: 配置 app.json 添加 expo-router scheme**

```json
{
  "expo": {
    "name": "AI日程计划",
    "slug": "ai-scheduler",
    "version": "1.0.0",
    "orientation": "portrait",
    "scheme": "ai-scheduler",
    "platforms": ["android"],
    "android": { "package": "com.aischeduler.app" },
    "plugins": ["expo-router"]
  }
}
```

- [ ] **Step 5: 配置 babel.config.js**

```javascript
module.exports = function(api) {
  api.cache(true);
  return {
    presets: ['babel-preset-expo'],
    plugins: ['react-native-reanimated/plugin'],
  };
};
```

- [ ] **Step 6: 创建目录结构**

```bash
mkdir -p E:/claude/ai-scheduler/app/\(tabs\) E:/claude/ai-scheduler/src/components E:/claude/ai-scheduler/__tests__
```

- [ ] **Step 7: 验证项目可启动**

```bash
cd E:/claude/ai-scheduler && npx expo export --platform android 2>&1 | tail -5
```

Expected: 无错误输出，生成 Android bundle 成功

---

### Task 2: TypeScript 类型定义

**Files:**
- Create: `E:/claude/ai-scheduler/src/types.ts`

**Produces:** `ScheduleItem`, `BlockedSlot`, `ScheduleInput`, `ClaudeResponse` 类型

- [ ] **Step 1: 创建类型定义文件**

```typescript
// src/types.ts

/** 日程条目 — 单个已安排的日程 */
export interface ScheduleItem {
  id: string;
  title: string;           // "晨跑"
  description: string;     // 用户原始输入
  startTime: string;       // "HH:mm" 24h
  endTime: string;         // "HH:mm" 24h
  date: string;            // "YYYY-MM-DD"
  isAiGenerated: boolean;
}

/** 用户设置的占用时段 (不可用时间) */
export interface BlockedSlot {
  id: string;
  name: string;            // "上班时间"
  startHour: number;       // 0-23
  endHour: number;         // 0-23, must > startHour
  daysOfWeek: number[];    // 0=Sun ... 6=Sat
}

/** Claude API 返回的日程原始条目 (不含 id) */
export interface ScheduleInput {
  title: string;
  date: string;
  startTime: string;
  endTime: string;
}

/** Claude API 工具调用返回结构 */
export interface ClaudeResponse {
  items: ScheduleInput[];
}

/** AI 生成的请求参数 */
export interface GenerateParams {
  apiKey: string;
  userInput: string;
  blockedSlots: BlockedSlot[];
  existingItems: ScheduleItem[];
  startDate: string;
  endDate: string;
}
```

- [ ] **Step 2: 验证 TypeScript 编译**

```bash
cd E:/claude/ai-scheduler && npx tsc --noEmit src/types.ts
```

Expected: 无错误

---

### Task 3: 工具函数

**Files:**
- Create: `E:/claude/ai-scheduler/src/utils.ts`

**Consumes:** `types.ts` (BlockedSlot)
**Produces:** `generateId()`, `formatTime()`, `getToday()`, `getFriendlyDate()`, `isSlotBlocked()`, `getAvailableSlots()`

- [ ] **Step 1: 创建工具函数文件**

```typescript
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
  const d = dayjs(date);
  const today = dayjs();
  if (d.isSame(today, 'day')) return '今天';
  if (d.isSame(today.add(1, 'day'), 'day')) return '明天';
  if (d.isSame(today.subtract(1, 'day'), 'day')) return '昨天';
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
```

- [ ] **Step 2: 创建工具函数单元测试**

```typescript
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
```

- [ ] **Step 3: 运行测试验证**

```bash
cd E:/claude/ai-scheduler && npx jest __tests__/utils.test.ts
```

Expected: 全部 9 个测试通过

---

### Task 4: Zustand 状态管理 + 持久化

**Files:**
- Create: `E:/claude/ai-scheduler/src/store.ts`

**Consumes:** `types.ts` (ScheduleItem, BlockedSlot)
**Produces:** `useStore` hook — `scheduleItems`, `blockedSlots`, `apiKey`, `setApiKey`, `addBlockedSlot`, `removeBlockedSlot`, `addScheduleItems`, `removeScheduleItem`, `getItemsForDate`, `getItemsForDateRange`, `hydrate`

- [ ] **Step 1: 创建 Zustand store**

```typescript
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
```

- [ ] **Step 2: 创建 Store 单元测试**

```typescript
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
```

- [ ] **Step 3: 运行测试**

```bash
cd E:/claude/ai-scheduler && npx jest __tests__/store.test.ts
```

Expected: 全部测试通过

---

### Task 5: Claude API 服务

**Files:**
- Create: `E:/claude/ai-scheduler/src/claude.ts`

**Consumes:** `types.ts` (GenerateParams, ScheduleItem, ScheduleInput), `utils.ts` (generateId)
**Produces:** `generateSchedule(params)` → `Promise<ScheduleItem[]>`

- [ ] **Step 1: 创建 Claude API 服务**

```typescript
// src/claude.ts
import { GenerateParams, ScheduleItem, ScheduleInput } from './types';
import { generateId } from './utils';

const CLAUDE_API_URL = 'https://api.anthropic.com/v1/messages';

export async function generateSchedule(params: GenerateParams): Promise<ScheduleItem[]> {
  const { apiKey, userInput, blockedSlots, existingItems, startDate, endDate } = params;

  const blockedDesc = blockedSlots
    .map((s) => `${s.name}: ${s.startHour}:00-${s.endHour}:00 (星期${s.daysOfWeek.join(',')})`)
    .join('; ');

  const existingDesc = existingItems
    .map((i) => `${i.date} ${i.startTime}-${i.endTime} ${i.title}`)
    .join('; ');

  const systemPrompt = `你是一个日程规划助手。根据用户的自然语言需求，生成合理的日程安排。

规则：
1. 日期范围: ${startDate} 到 ${endDate}
2. 用户不可用时段: ${blockedDesc || '无'}
3. 已有日程 (避免冲突): ${existingDesc || '无'}
4. 合理分配：运动类安排到早晨7-8点或傍晚18-19点，阅读/学习安排在晚间20-22点
5. 时间格式 HH:mm (24小时制)，日期格式 YYYY-MM-DD
6. title 使用简短中文`;

  const response = await fetch(CLAUDE_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-api-key': apiKey,
      'anthropic-version': '2023-06-01',
    },
    body: JSON.stringify({
      model: 'claude-sonnet-4-6',
      max_tokens: 4096,
      system: systemPrompt,
      messages: [{ role: 'user', content: userInput }],
      tools: [
        {
          name: 'create_schedule',
          description: '创建日程安排',
          input_schema: {
            type: 'object',
            properties: {
              items: {
                type: 'array',
                items: {
                  type: 'object',
                  properties: {
                    title: { type: 'string', description: '活动名称 (简短中文)' },
                    date: { type: 'string', description: '日期 YYYY-MM-DD' },
                    startTime: { type: 'string', description: '开始时间 HH:mm' },
                    endTime: { type: 'string', description: '结束时间 HH:mm' },
                  },
                  required: ['title', 'date', 'startTime', 'endTime'],
                },
              },
            },
            required: ['items'],
          },
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API请求失败 (${response.status}): ${errorText}`);
  }

  const data = await response.json();

  // 提取 tool_use 中的结构化结果
  const toolBlock = data.content?.find((c: any) => c.type === 'tool_use');
  if (!toolBlock?.input?.items || !Array.isArray(toolBlock.input.items)) {
    throw new Error('AI返回格式异常，请重试');
  }

  return toolBlock.input.items.map((item: ScheduleInput) => ({
    id: generateId(),
    title: item.title,
    description: userInput,
    startTime: item.startTime,
    endTime: item.endTime,
    date: item.date,
    isAiGenerated: true,
  }));
}
```

- [ ] **Step 2: 创建 Claude 服务单元测试**

```typescript
// __tests__/claude.test.ts
import { generateSchedule } from '../src/claude';

const mockFetch = jest.fn();
global.fetch = mockFetch as any;

describe('generateSchedule', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('parses valid Claude tool_use response', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        content: [
          { type: 'text', text: '好的，我来为您安排。' },
          {
            type: 'tool_use',
            name: 'create_schedule',
            input: {
              items: [
                { title: '晨跑', date: '2026-06-22', startTime: '07:00', endTime: '07:30' },
              ],
            },
          },
        ],
      }),
    });

    const result = await generateSchedule({
      apiKey: 'sk-test',
      userInput: '每天跑步30分钟',
      blockedSlots: [],
      existingItems: [],
      startDate: '2026-06-22',
      endDate: '2026-06-28',
    });

    expect(result).toHaveLength(1);
    expect(result[0].title).toBe('晨跑');
    expect(result[0].isAiGenerated).toBe(true);
    expect(result[0].id).toBeDefined();
  });

  it('throws on API error', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: false,
      status: 401,
      text: () => Promise.resolve('Unauthorized'),
    });

    await expect(generateSchedule({
      apiKey: 'bad-key',
      userInput: 'test',
      blockedSlots: [],
      existingItems: [],
      startDate: '2026-06-22',
      endDate: '2026-06-28',
    })).rejects.toThrow('API请求失败');
  });

  it('throws on unexpected response format', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({ content: [{ type: 'text', text: 'no tools' }] }),
    });

    await expect(generateSchedule({
      apiKey: 'sk-test',
      userInput: 'test',
      blockedSlots: [],
      existingItems: [],
      startDate: '2026-06-22',
      endDate: '2026-06-28',
    })).rejects.toThrow('AI返回格式异常');
  });
});
```

- [ ] **Step 3: 运行测试**

```bash
cd E:/claude/ai-scheduler && npx jest __tests__/claude.test.ts
```

Expected: 全部 3 个测试通过

---

### Task 6: 本地降级排布器

**Files:**
- Create: `E:/claude/ai-scheduler/src/scheduler.ts`

**Consumes:** `types.ts`, `utils.ts`
**Produces:** `fallbackSchedule(params)` → `ScheduleItem[]`

- [ ] **Step 1: 创建降级排布器**

```typescript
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
```

- [ ] **Step 2: 创建降级排布器测试**

```typescript
// __tests__/scheduler.test.ts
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
```

- [ ] **Step 3: 运行测试**

```bash
cd E:/claude/ai-scheduler && npx jest __tests__/scheduler.test.ts
```

Expected: 全部测试通过

---

### Task 7: 导航布局 (expo-router)

**Files:**
- Create: `E:/claude/ai-scheduler/app/_layout.tsx` (根布局)
- Create: `E:/claude/ai-scheduler/app/(tabs)/_layout.tsx` (Tab 布局)
- Create: `E:/claude/ai-scheduler/app/(tabs)/index.tsx` (重定向)
- Create: `E:/claude/ai-scheduler/app/(tabs)/list.tsx` (占位)
- Create: `E:/claude/ai-scheduler/app/(tabs)/calendar.tsx` (占位)
- Create: `E:/claude/ai-scheduler/app/(tabs)/settings.tsx` (占位)
- Create: `E:/claude/ai-scheduler/app/chat.tsx` (占位)

**Consumes:** store
**Produces:** 可导航的 Tab + Modal 路由骨架

- [ ] **Step 1: 创建根布局**

```typescript
// app/_layout.tsx
import { Stack } from 'expo-router';
import { useEffect } from 'react';
import { useStore } from '../src/store';

export default function RootLayout() {
  const hydrate = useStore((s) => s.hydrate);

  useEffect(() => {
    hydrate();
  }, []);

  return (
    <Stack>
      <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
      <Stack.Screen
        name="chat"
        options={{
          presentation: 'modal',
          title: 'AI 生成日程',
          headerStyle: { backgroundColor: '#4A90D9' },
          headerTintColor: '#fff',
          headerTitleStyle: { fontWeight: '600' },
        }}
      />
    </Stack>
  );
}
```

- [ ] **Step 2: 创建 Tab 布局**

```typescript
// app/(tabs)/_layout.tsx
import { Tabs } from 'expo-router';
import { Ionicons } from '@expo/vector-icons';

export default function TabLayout() {
  return (
    <Tabs
      screenOptions={{
        tabBarActiveTintColor: '#4A90D9',
        tabBarInactiveTintColor: '#999',
        tabBarStyle: {
          backgroundColor: '#fff',
          borderTopColor: '#eee',
          height: 60,
          paddingBottom: 8,
        },
        headerStyle: { backgroundColor: '#4A90D9' },
        headerTintColor: '#fff',
        headerTitleStyle: { fontWeight: '600' },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{ href: null }} // 隐藏此 tab
      />
      <Tabs.Screen
        name="list"
        options={{
          title: '日程',
          tabBarIcon: ({ color, size }) => <Ionicons name="list" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="calendar"
        options={{
          title: '日历',
          tabBarIcon: ({ color, size }) => <Ionicons name="calendar" size={size} color={color} />,
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: '设置',
          tabBarIcon: ({ color, size }) => <Ionicons name="settings-outline" size={size} color={color} />,
        }}
      />
    </Tabs>
  );
}
```

- [ ] **Step 3: 创建占位页面**

```typescript
// app/(tabs)/index.tsx
import { Redirect } from 'expo-router';
export default function Index() {
  return <Redirect href="/list" />;
}
```

```typescript
// app/(tabs)/list.tsx (占位)
import { View, Text, StyleSheet } from 'react-native';
export default function ListScreen() {
  return (
    <View style={styles.container}>
      <Text style={styles.text}>日程列表</Text>
    </View>
  );
}
const styles = StyleSheet.create({ container: { flex: 1, justifyContent: 'center', alignItems: 'center' }, text: { fontSize: 18 } });
```

```typescript
// app/(tabs)/calendar.tsx
import { View, Text, StyleSheet } from 'react-native';
export default function CalendarScreen() {
  return <View style={styles.container}><Text style={styles.text}>日历视图</Text></View>;
}
const styles = StyleSheet.create({ container: { flex: 1, justifyContent: 'center', alignItems: 'center' }, text: { fontSize: 18 } });
```

```typescript
// app/(tabs)/settings.tsx
import { View, Text, StyleSheet } from 'react-native';
export default function SettingsScreen() {
  return <View style={styles.container}><Text style={styles.text}>设置</Text></View>;
}
const styles = StyleSheet.create({ container: { flex: 1, justifyContent: 'center', alignItems: 'center' }, text: { fontSize: 18 } });
```

```typescript
// app/chat.tsx
import { View, Text, StyleSheet } from 'react-native';
export default function ChatScreen() {
  return <View style={styles.container}><Text style={styles.text}>AI 对话</Text></View>;
}
const styles = StyleSheet.create({ container: { flex: 1, justifyContent: 'center', alignItems: 'center' }, text: { fontSize: 18 } });
```

- [ ] **Step 4: 验证构建**

```bash
cd E:/claude/ai-scheduler && npx expo export --platform android 2>&1 | tail -10
```

Expected: 构建成功，无错误

---

### Task 8: 设置页面

**Files:**
- Modify: `E:/claude/ai-scheduler/app/(tabs)/settings.tsx`
- Create: `E:/claude/ai-scheduler/src/components/ApiKeyInput.tsx`
- Create: `E:/claude/ai-scheduler/src/components/BlockedSlotCard.tsx`

**Consumes:** store (apiKey, blockedSlots, setApiKey, addBlockedSlot, removeBlockedSlot)

- [ ] **Step 1: 创建 ApiKeyInput 组件**

```typescript
// src/components/ApiKeyInput.tsx
import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import { useStore } from '../store';

export function ApiKeyInput() {
  const apiKey = useStore((s) => s.apiKey);
  const setApiKey = useStore((s) => s.setApiKey);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);

  const handleSave = () => {
    setApiKey(value.trim());
    setEditing(false);
  };

  if (!editing && apiKey) {
    return (
      <View style={styles.container}>
        <Text style={styles.label}>Claude API Key</Text>
        <View style={styles.row}>
          <Text style={styles.masked}>{apiKey.slice(0, 7)}...{apiKey.slice(-4)}</Text>
          <TouchableOpacity onPress={() => { setValue(apiKey); setEditing(true); }}>
            <Text style={styles.action}>修改</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Claude API Key</Text>
      <Text style={styles.hint}>用于调用 AI 生成日程，密钥仅保存在本地</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={setValue}
        placeholder="sk-ant-..."
        placeholderTextColor="#999"
        secureTextEntry={!showKey}
        autoCapitalize="none"
      />
      <View style={styles.row}>
        <TouchableOpacity onPress={() => setShowKey(!showKey)}>
          <Text style={styles.action}>{showKey ? '隐藏' : '显示'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSave} style={styles.saveBtn}>
          <Text style={styles.saveText}>保存</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#fff', marginBottom: 8, borderRadius: 12, marginHorizontal: 16 },
  label: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  hint: { fontSize: 12, color: '#999', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 14, color: '#333' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  masked: { fontSize: 14, color: '#666', fontFamily: 'monospace' },
  action: { fontSize: 14, color: '#4A90D9' },
  saveBtn: { backgroundColor: '#4A90D9', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 6 },
  saveText: { color: '#fff', fontSize: 14, fontWeight: '600' },
});
```

- [ ] **Step 2: 创建 BlockedSlotCard 组件**

```typescript
// src/components/BlockedSlotCard.tsx
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { BlockedSlot } from '../types';
import { useStore } from '../store';

const DAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

export function BlockedSlotCard({ slot }: { slot: BlockedSlot }) {
  const removeBlockedSlot = useStore((s) => s.removeBlockedSlot);

  return (
    <View style={styles.card}>
      <View style={styles.info}>
        <Text style={styles.name}>{slot.name}</Text>
        <Text style={styles.time}>
          {String(slot.startHour).padStart(2, '0')}:00 - {String(slot.endHour).padStart(2, '0')}:00
        </Text>
        <Text style={styles.days}>
          每周{slot.daysOfWeek.map((d) => DAY_NAMES[d]).join('、')}
        </Text>
      </View>
      <TouchableOpacity onPress={() => removeBlockedSlot(slot.id)} style={styles.deleteBtn}>
        <Text style={styles.deleteText}>删除</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#fff', borderRadius: 10, marginBottom: 8, marginHorizontal: 16 },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: '#333' },
  time: { fontSize: 13, color: '#666', marginTop: 2 },
  days: { fontSize: 12, color: '#999', marginTop: 2 },
  deleteBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  deleteText: { color: '#E74C3C', fontSize: 14 },
});
```

- [ ] **Step 3: 实现完整设置页面**

```typescript
// app/(tabs)/settings.tsx
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useState } from 'react';
import { useStore } from '../src/store';
import { generateId } from '../src/utils';
import { ApiKeyInput } from '../src/components/ApiKeyInput';
import { BlockedSlotCard } from '../src/components/BlockedSlotCard';
import { BlockedSlot } from '../src/types';
import { Ionicons } from '@expo/vector-icons';

const DAY_OPTIONS = [
  { value: 0, label: '日' },
  { value: 1, label: '一' },
  { value: 2, label: '二' },
  { value: 3, label: '三' },
  { value: 4, label: '四' },
  { value: 5, label: '五' },
  { value: 6, label: '六' },
];

export default function SettingsScreen() {
  const blockedSlots = useStore((s) => s.blockedSlots);
  const addBlockedSlot = useStore((s) => s.addBlockedSlot);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [startHour, setStartHour] = useState('9');
  const [endHour, setEndHour] = useState('18');
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]);

  const toggleDay = (day: number) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  };

  const handleAdd = () => {
    if (!name.trim()) { Alert.alert('提示', '请输入时段名称'); return; }
    const sh = parseInt(startHour);
    const eh = parseInt(endHour);
    if (isNaN(sh) || isNaN(eh) || sh >= eh) { Alert.alert('提示', '时间范围不合法'); return; }
    if (selectedDays.length === 0) { Alert.alert('提示', '请至少选择一天'); return; }

    const slot: BlockedSlot = {
      id: generateId(),
      name: name.trim(),
      startHour: sh,
      endHour: eh,
      daysOfWeek: selectedDays,
    };
    addBlockedSlot(slot);
    setName('');
    setStartHour('9');
    setEndHour('18');
    setSelectedDays([1, 2, 3, 4, 5]);
    setShowForm(false);
  };

  return (
    <ScrollView style={styles.container}>
      {/* API Key Section */}
      <Text style={styles.sectionTitle}>AI 设置</Text>
      <ApiKeyInput />

      {/* Blocked Slots Section */}
      <Text style={styles.sectionTitle}>占用时段</Text>
      <Text style={styles.sectionHint}>标记每天的固定占用的时间段（如上班），AI 将避开这些时间</Text>

      {blockedSlots.map((slot) => (
        <BlockedSlotCard key={slot.id} slot={slot} />
      ))}

      {showForm ? (
        <View style={styles.form}>
          <Text style={styles.formLabel}>时段名称</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="如：上班时间" placeholderTextColor="#999" />
          <View style={styles.timeRow}>
            <View style={styles.timeCol}>
              <Text style={styles.formLabel}>开始</Text>
              <TextInput style={styles.input} value={startHour} onChangeText={setStartHour} keyboardType="numeric" placeholder="9" placeholderTextColor="#999" />
            </View>
            <Text style={styles.timeSep}>—</Text>
            <View style={styles.timeCol}>
              <Text style={styles.formLabel}>结束</Text>
              <TextInput style={styles.input} value={endHour} onChangeText={setEndHour} keyboardType="numeric" placeholder="18" placeholderTextColor="#999" />
            </View>
          </View>
          <Text style={styles.formLabel}>重复日</Text>
          <View style={styles.dayRow}>
            {DAY_OPTIONS.map((d) => (
              <TouchableOpacity
                key={d.value}
                onPress={() => toggleDay(d.value)}
                style={[styles.dayChip, selectedDays.includes(d.value) && styles.dayChipActive]}
              >
                <Text style={[styles.dayText, selectedDays.includes(d.value) && styles.dayTextActive]}>{d.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.formActions}>
            <TouchableOpacity onPress={() => setShowForm(false)} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleAdd} style={styles.addBtn}>
              <Text style={styles.addText}>添加</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity onPress={() => setShowForm(true)} style={styles.addSlotBtn}>
          <Ionicons name="add-circle-outline" size={20} color="#4A90D9" />
          <Text style={styles.addSlotText}>添加上班/占用时段</Text>
        </TouchableOpacity>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginTop: 20, marginBottom: 4, marginLeft: 16, color: '#333' },
  sectionHint: { fontSize: 12, color: '#999', marginBottom: 8, marginLeft: 16 },
  form: { backgroundColor: '#fff', margin: 16, padding: 16, borderRadius: 12 },
  formLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 4, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 10, fontSize: 14, color: '#333' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeCol: { flex: 1 },
  timeSep: { marginTop: 24, color: '#999' },
  dayRow: { flexDirection: 'row', gap: 6, marginTop: 4 },
  dayChip: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: '#ddd', justifyContent: 'center', alignItems: 'center' },
  dayChipActive: { backgroundColor: '#4A90D9', borderColor: '#4A90D9' },
  dayText: { fontSize: 13, color: '#666' },
  dayTextActive: { color: '#fff' },
  formActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 16, gap: 12 },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 8 },
  cancelText: { color: '#999', fontSize: 14 },
  addBtn: { backgroundColor: '#4A90D9', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 6 },
  addText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  addSlotBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, marginHorizontal: 16, borderWidth: 1, borderColor: '#4A90D9', borderStyle: 'dashed', borderRadius: 12 },
  addSlotText: { color: '#4A90D9', fontSize: 14, marginLeft: 6 },
});
```

- [ ] **Step 4: 验证构建**

```bash
cd E:/claude/ai-scheduler && npx expo export --platform android 2>&1 | tail -5
```

---

### Task 9: AI 对话页面 (Chat Screen)

**Files:**
- Modify: `E:/claude/ai-scheduler/app/chat.tsx`

**Consumes:** store, claude.ts, scheduler.ts, utils.ts
**Produces:** 功能完整的 AI 输入页面

- [ ] **Step 1: 实现 AI 对话页面**

```typescript
// app/chat.tsx
import { View, Text, StyleSheet, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, Alert, KeyboardAvoidingView, Platform } from 'react-native';
import { useState } from 'react';
import { router } from 'expo-router';
import { useStore } from '../src/store';
import { generateSchedule } from '../src/claude';
import { fallbackSchedule } from '../src/scheduler';
import { getToday } from '../src/utils';
import dayjs from 'dayjs';

export default function ChatScreen() {
  const apiKey = useStore((s) => s.apiKey);
  const blockedSlots = useStore((s) => s.blockedSlots);
  const scheduleItems = useStore((s) => s.scheduleItems);
  const addScheduleItems = useStore((s) => s.addScheduleItems);

  const [input, setInput] = useState('');
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState('');
  const [result, setResult] = useState<{ count: number; preview: string } | null>(null);

  const handleGenerate = async () => {
    const trimmed = input.trim();
    if (!trimmed) {
      Alert.alert('请输入内容', '例如：下周每天跑步30分钟\n本周每天阅读1小时');
      return;
    }
    if (!apiKey) {
      Alert.alert('请先设置 API Key', '前往"设置"页面输入 Claude API Key');
      return;
    }

    setLoading(true);
    setStatus('正在分析需求...');
    setResult(null);

    const today = getToday();
    const endDate = dayjs().add(14, 'day').format('YYYY-MM-DD');

    try {
      setStatus('正在调用 AI 生成日程...');
      const items = await generateSchedule({
        apiKey,
        userInput: trimmed,
        blockedSlots,
        existingItems: scheduleItems,
        startDate: today,
        endDate,
      });

      addScheduleItems(items);
      setResult({ count: items.length, preview: items.slice(0, 3).map((i) => `${i.date} ${i.startTime} ${i.title}`).join('\n') });
      setStatus('生成完成！');
    } catch (e: any) {
      console.log('AI 生成失败, 使用本地排布:', e.message);
      setStatus('AI 暂不可用，使用本地排布...');
      try {
        const items = fallbackSchedule({ userInput: trimmed, blockedSlots, startDate: today, endDate });
        addScheduleItems(items);
        setResult({ count: items.length, preview: items.slice(0, 3).map((i) => `${i.date} ${i.startTime} ${i.title}`).join('\n') });
        setStatus('已使用本地排布生成 (非AI)');
      } catch (e2: any) {
        setStatus('生成失败，请重试');
        Alert.alert('错误', '日程生成失败，请检查网络和 API Key 后重试');
      }
    } finally {
      setLoading(false);
    }
  };

  const handleViewSchedule = () => {
    router.back();
  };

  return (
    <KeyboardAvoidingView style={styles.container} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView style={styles.content} contentContainerStyle={{ padding: 16 }}>
        {/* Status */}
        {status ? (
          <View style={styles.statusCard}>
            {loading && <ActivityIndicator size="small" color="#4A90D9" style={{ marginBottom: 8 }} />}
            <Text style={styles.statusText}>{status}</Text>
          </View>
        ) : null}

        {/* Result */}
        {result ? (
          <View style={styles.resultCard}>
            <Text style={styles.resultTitle}>✅ 已生成 {result.count} 项日程</Text>
            <Text style={styles.resultPreview}>{result.preview}{result.count > 3 ? '\n...' : ''}</Text>
            <TouchableOpacity onPress={handleViewSchedule} style={styles.viewBtn}>
              <Text style={styles.viewBtnText}>查看日程 →</Text>
            </TouchableOpacity>
          </View>
        ) : null}

        {/* Empty state */}
        {!loading && !result ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>💬</Text>
            <Text style={styles.emptyTitle}>告诉我你想做什么</Text>
            <Text style={styles.emptyHint}>
              试试这些：{'\n'}
              "下周每天跑步30分钟"{'\n'}
              "这周一到周五晚上阅读1小时"{'\n'}
              "每天早晨7点冥想15分钟"
            </Text>
          </View>
        ) : null}
      </ScrollView>

      {/* Input Bar */}
      <View style={styles.inputBar}>
        <TextInput
          style={styles.textInput}
          value={input}
          onChangeText={setInput}
          placeholder="例如：下周每天跑步30分钟"
          placeholderTextColor="#999"
          multiline
          maxLength={500}
          editable={!loading}
        />
        <TouchableOpacity
          onPress={handleGenerate}
          disabled={loading || !input.trim()}
          style={[styles.generateBtn, (!input.trim() || loading) && styles.generateBtnDisabled]}
        >
          {loading ? (
            <ActivityIndicator size="small" color="#fff" />
          ) : (
            <Text style={styles.generateBtnText}>生成</Text>
          )}
        </TouchableOpacity>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  content: { flex: 1 },
  statusCard: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12, alignItems: 'center' },
  statusText: { fontSize: 14, color: '#666' },
  resultCard: { backgroundColor: '#fff', padding: 16, borderRadius: 12, marginBottom: 12 },
  resultTitle: { fontSize: 16, fontWeight: '700', color: '#27AE60', marginBottom: 8 },
  resultPreview: { fontSize: 14, color: '#333', lineHeight: 22, fontFamily: 'monospace' },
  viewBtn: { marginTop: 12, alignSelf: 'flex-end' },
  viewBtnText: { fontSize: 15, color: '#4A90D9', fontWeight: '600' },
  emptyState: { alignItems: 'center', paddingTop: 60 },
  emptyIcon: { fontSize: 48, marginBottom: 12 },
  emptyTitle: { fontSize: 18, fontWeight: '700', color: '#333', marginBottom: 8 },
  emptyHint: { fontSize: 14, color: '#999', textAlign: 'center', lineHeight: 24 },
  inputBar: { flexDirection: 'row', padding: 12, backgroundColor: '#fff', borderTopWidth: 1, borderTopColor: '#eee', alignItems: 'flex-end' },
  textInput: { flex: 1, borderWidth: 1, borderColor: '#ddd', borderRadius: 12, padding: 12, fontSize: 15, color: '#333', maxHeight: 100 },
  generateBtn: { backgroundColor: '#4A90D9', paddingHorizontal: 20, paddingVertical: 14, borderRadius: 12, marginLeft: 8, minWidth: 64, alignItems: 'center' },
  generateBtnDisabled: { backgroundColor: '#B0C4DE' },
  generateBtnText: { color: '#fff', fontSize: 15, fontWeight: '700' },
});
```

- [ ] **Step 2: 验证构建**

```bash
cd E:/claude/ai-scheduler && npx expo export --platform android 2>&1 | tail -5
```

---

### Task 10: UI 组件 (ScheduleCard, DayGroup, EmptyState, FAB)

**Files:**
- Create: `E:/claude/ai-scheduler/src/components/ScheduleCard.tsx`
- Create: `E:/claude/ai-scheduler/src/components/DayGroup.tsx`
- Create: `E:/claude/ai-scheduler/src/components/EmptyState.tsx`
- Create: `E:/claude/ai-scheduler/src/components/FAB.tsx`

**Consumes:** types.ts, utils.ts, store

- [ ] **Step 1: 创建 ScheduleCard 组件**

```typescript
// src/components/ScheduleCard.tsx
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { ScheduleItem } from '../types';
import { useStore } from '../store';
import { Ionicons } from '@expo/vector-icons';

export function ScheduleCard({ item }: { item: ScheduleItem }) {
  const removeScheduleItem = useStore((s) => s.removeScheduleItem);

  return (
    <View style={styles.card}>
      <View style={styles.timeCol}>
        <Text style={styles.time}>{item.startTime}</Text>
        <View style={styles.timeLine} />
        <Text style={styles.time}>{item.endTime}</Text>
      </View>
      <View style={styles.content}>
        <Text style={styles.title}>{item.title}</Text>
        {item.isAiGenerated && (
          <View style={styles.aiBadge}>
            <Ionicons name="sparkles" size={10} color="#4A90D9" />
            <Text style={styles.aiText}>AI</Text>
          </View>
        )}
      </View>
      <TouchableOpacity onPress={() => removeScheduleItem(item.id)} style={styles.deleteBtn}>
        <Ionicons name="close-circle" size={20} color="#ccc" />
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', backgroundColor: '#fff', marginHorizontal: 16, marginBottom: 1, paddingVertical: 12, paddingRight: 12, alignItems: 'center' },
  timeCol: { width: 56, alignItems: 'center' },
  time: { fontSize: 12, color: '#999', fontFamily: 'monospace' },
  timeLine: { width: 1, height: 12, backgroundColor: '#e0e0e0', marginVertical: 2 },
  content: { flex: 1, flexDirection: 'row', alignItems: 'center', gap: 6 },
  title: { fontSize: 15, color: '#333', fontWeight: '500' },
  aiBadge: { flexDirection: 'row', alignItems: 'center', backgroundColor: '#EBF3FC', paddingHorizontal: 6, paddingVertical: 2, borderRadius: 4, gap: 2 },
  aiText: { fontSize: 10, color: '#4A90D9', fontWeight: '600' },
  deleteBtn: { padding: 4 },
});
```

- [ ] **Step 2: 创建 DayGroup 组件**

```typescript
// src/components/DayGroup.tsx
import { View, Text, StyleSheet } from 'react-native';
import { ScheduleItem } from '../types';
import { getFriendlyDate } from '../utils';
import { ScheduleCard } from './ScheduleCard';

export function DayGroup({ date, items }: { date: string; items: ScheduleItem[] }) {
  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.date}>{getFriendlyDate(date)}</Text>
        <Text style={styles.count}>{items.length}项</Text>
      </View>
      {items.map((item) => (
        <ScheduleCard key={item.id} item={item} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { marginBottom: 8 },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 10 },
  date: { fontSize: 15, fontWeight: '700', color: '#333' },
  count: { fontSize: 12, color: '#999' },
});
```

- [ ] **Step 3: 创建 EmptyState 和 FAB 组件**

```typescript
// src/components/EmptyState.tsx
import { View, Text, StyleSheet } from 'react-native';

export function EmptyState() {
  return (
    <View style={styles.container}>
      <Text style={styles.icon}>📅</Text>
      <Text style={styles.title}>暂无日程</Text>
      <Text style={styles.hint}>点击右下角 + 号{'\n'}用 AI 生成你的日程计划</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, justifyContent: 'center', alignItems: 'center', paddingBottom: 80 },
  icon: { fontSize: 48, marginBottom: 12 },
  title: { fontSize: 18, fontWeight: '600', color: '#333', marginBottom: 8 },
  hint: { fontSize: 14, color: '#999', textAlign: 'center', lineHeight: 22 },
});
```

```typescript
// src/components/FAB.tsx
import { TouchableOpacity, StyleSheet } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';

export function FAB() {
  return (
    <TouchableOpacity
      style={styles.fab}
      onPress={() => router.push('/chat')}
      activeOpacity={0.8}
    >
      <Ionicons name="sparkles" size={24} color="#fff" />
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  fab: {
    position: 'absolute',
    bottom: 20,
    right: 20,
    width: 56,
    height: 56,
    borderRadius: 28,
    backgroundColor: '#4A90D9',
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 6,
    shadowColor: '#4A90D9',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 8,
  },
});
```

---

### Task 11: 列表视图 (时间轴)

**Files:**
- Modify: `E:/claude/ai-scheduler/app/(tabs)/list.tsx`

**Consumes:** DayGroup, EmptyState, FAB, store, utils

- [ ] **Step 1: 实现列表页面**

```typescript
// app/(tabs)/list.tsx
import { View, StyleSheet, FlatList, Text } from 'react-native';
import { useMemo } from 'react';
import { useStore } from '../src/store';
import { DayGroup } from '../src/components/DayGroup';
import { EmptyState } from '../src/components/EmptyState';
import { FAB } from '../src/components/FAB';
import { getToday } from '../src/utils';
import dayjs from 'dayjs';

const DAYS_TO_SHOW = 14;

export default function ListScreen() {
  const scheduleItems = useStore((s) => s.scheduleItems);
  const _hydrated = useStore((s) => s._hydrated);

  const dayGroups = useMemo(() => {
    const today = getToday();
    const end = dayjs().add(DAYS_TO_SHOW, 'day').format('YYYY-MM-DD');
    const dates: string[] = [];
    let current = dayjs(today);
    while (current.format('YYYY-MM-DD') <= end) {
      dates.push(current.format('YYYY-MM-DD'));
      current = current.add(1, 'day');
    }

    return dates
      .map((date) => ({
        date,
        items: scheduleItems
          .filter((i) => i.date === date)
          .sort((a, b) => a.startTime.localeCompare(b.startTime)),
      }))
      .filter((g) => g.items.length > 0);
  }, [scheduleItems]);

  if (!_hydrated) {
    return (
      <View style={styles.loading}>
        <Text style={{ color: '#999' }}>加载中...</Text>
      </View>
    );
  }

  if (dayGroups.length === 0) {
    return (
      <View style={styles.container}>
        <EmptyState />
        <FAB />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={dayGroups}
        keyExtractor={(item) => item.date}
        renderItem={({ item }) => <DayGroup date={item.date} items={item.items} />}
        contentContainerStyle={{ paddingTop: 4, paddingBottom: 80 }}
        showsVerticalScrollIndicator={false}
      />
      <FAB />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
```

---

### Task 12: 日历视图

**Files:**
- Modify: `E:/claude/ai-scheduler/app/(tabs)/calendar.tsx`

**Consumes:** store, utils, react-native-calendars, ScheduleCard, FAB

- [ ] **Step 1: 实现日历页面**

```typescript
// app/(tabs)/calendar.tsx
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useState, useMemo } from 'react';
import { Calendar } from 'react-native-calendars';
import { useStore } from '../src/store';
import { ScheduleCard } from '../src/components/ScheduleCard';
import { FAB } from '../src/components/FAB';
import { getToday } from '../src/utils';
import type { MarkedDates } from 'react-native-calendars/src/types';

export default function CalendarScreen() {
  const scheduleItems = useStore((s) => s.scheduleItems);
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [viewMode, setViewMode] = useState<'week' | 'month'>('month');

  // Build marked dates
  const markedDates: MarkedDates = useMemo(() => {
    const marks: MarkedDates = {};
    const dateCount: Record<string, number> = {};
    scheduleItems.forEach((i) => {
      dateCount[i.date] = (dateCount[i.date] || 0) + 1;
    });

    Object.entries(dateCount).forEach(([date, count]) => {
      const isSelected = date === selectedDate;
      marks[date] = {
        selected: isSelected,
        selectedColor: isSelected ? '#4A90D9' : undefined,
        marked: !isSelected,
        dotColor: '#4A90D9',
      };
    });

    // Ensure selected date is always marked
    if (!marks[selectedDate]) {
      marks[selectedDate] = { selected: true, selectedColor: '#4A90D9' };
    }

    return marks;
  }, [scheduleItems, selectedDate]);

  // Items for selected date
  const selectedItems = useMemo(() => {
    return scheduleItems
      .filter((i) => i.date === selectedDate)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [scheduleItems, selectedDate]);

  return (
    <View style={styles.container}>
      {/* View Mode Toggle */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          onPress={() => setViewMode('month')}
          style={[styles.toggleBtn, viewMode === 'month' && styles.toggleBtnActive]}
        >
          <Text style={[styles.toggleText, viewMode === 'month' && styles.toggleTextActive]}>月视图</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setViewMode('week')}
          style={[styles.toggleBtn, viewMode === 'week' && styles.toggleBtnActive]}
        >
          <Text style={[styles.toggleText, viewMode === 'week' && styles.toggleTextActive]}>周视图</Text>
        </TouchableOpacity>
      </View>

      <Calendar
        current={selectedDate}
        onDayPress={(day: { dateString: string }) => setSelectedDate(day.dateString)}
        markedDates={markedDates}
        theme={{
          selectedDayBackgroundColor: '#4A90D9',
          todayTextColor: '#4A90D9',
          arrowColor: '#4A90D9',
          dotColor: '#4A90D9',
          textMonthFontWeight: '600',
        }}
        hideExtraDays={viewMode === 'week'}
        firstDay={1}
        enableSwipeMonths
      />

      {/* Selected Date Items */}
      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>{selectedDate} 日程</Text>
        <Text style={styles.listCount}>{selectedItems.length}项</Text>
      </View>

      {selectedItems.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>当天暂无日程</Text>
        </View>
      ) : (
        <FlatList
          data={selectedItems}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ScheduleCard item={item} />}
          contentContainerStyle={{ paddingBottom: 80 }}
        />
      )}

      <FAB />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  toggleRow: { flexDirection: 'row', justifyContent: 'center', paddingVertical: 8, gap: 8, backgroundColor: '#fff' },
  toggleBtn: { paddingHorizontal: 20, paddingVertical: 6, borderRadius: 16, backgroundColor: '#f0f0f0' },
  toggleBtnActive: { backgroundColor: '#4A90D9' },
  toggleText: { fontSize: 13, color: '#666' },
  toggleTextActive: { color: '#fff', fontWeight: '600' },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  listTitle: { fontSize: 15, fontWeight: '600', color: '#333' },
  listCount: { fontSize: 12, color: '#999' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 14, color: '#999' },
});
```

- [ ] **Step 2: 验证最终构建**

```bash
cd E:/claude/ai-scheduler && npx expo export --platform android 2>&1 | tail -10
```

Expected: 构建成功

---

### Task 13: 最终集成测试与修复

- [ ] **Step 1: 运行全部单元测试**

```bash
cd E:/claude/ai-scheduler && npx jest --passWithNoTests
```

Expected: 所有已有测试通过

- [ ] **Step 2: TypeScript 全面类型检查**

```bash
cd E:/claude/ai-scheduler && npx tsc --noEmit
```

- [ ] **Step 3: 构建 Android APK**

```bash
cd E:/claude/ai-scheduler && npx expo export --platform android
```

Expected: 无错误，成功输出 Android bundle

- [ ] **Step 4: 检查各屏幕完整性**

确认功能清单：
- [x] 列表视图展示日程（按天分组，时间排序）
- [x] 月/周日历视图展示日程标记
- [x] AI 输入页面（提交需求、调用 API、显示结果）
- [x] 设置页面（API Key 管理、占用时段增删）
- [x] 本地降级排布（API 不可用时）
- [x] 空状态提示
- [x] FAB 浮动按钮跳转 AI 页面
