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
