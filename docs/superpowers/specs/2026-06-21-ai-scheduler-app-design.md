# AI日程计划表 App — 设计文档

**日期:** 2026-06-21
**范畴:** 全新项目
**定位:** 个人日常日程管理 Android App
**技术方案:** React Native (Expo) + TypeScript

---

## 1. 产品定位

个人日常日程管理 App，核心功能：用户输入自然语言需求（如"下周每天跑步30分钟"），AI 自动生成合理的日程安排并填入日历。

## 2. 核心功能

- **文字输入→AI一键生成日程**: 对接 Claude API，将用户自然语言转为合理日程
- **AI生成优化**: 根据用户空闲时段自动排布，避免时间冲突
- **日历视图 (周/月)**: 可视化查看已安排的日程
- **时间轴列表视图**: 按天分组的简洁列表展示
- **占用时段设置**: 用户手动标记常规不可用时段（如上班时间）
- **日程管理**: 查看、完成、删除日程项

## 3. 不包含的功能 (YAGNI)

- 任务提醒通知（精简范围）
- 完成打卡统计
- 子任务/步骤拆分
- 用户登录/注册
- 云端同步
- 语音输入

## 4. 用户流程

```
首次使用 → 设置占用时段 (如 9:00-18:00 上班)
                ↓
         首页 (默认: 今天列表视图)
       ┌────────┴────────┐
       ↓                 ↓
  [AI生成按钮]      [日历切换按钮]
       ↓                 ↓
  输入文字需求     周/月日历视图
  "下周每天跑步30分钟"
       ↓
  Claude API 生成
  合理日程安排
       ↓
  日程插入日历
  返回列表视图展示
```

## 5. 数据模型

```typescript
ScheduleItem {
  id: string
  title: string          // "晨跑"
  description: string    // 用户输入原文
  startTime: string      // ISO datetime
  endTime: string        // ISO datetime
  date: string           // "YYYY-MM-DD"
  isAiGenerated: boolean
}

BlockedSlot {
  id: string
  name: string           // "上班时间"
  startHour: number      // 9
  endHour: number        // 18
  daysOfWeek: number[]   // [1,2,3,4,5] 1=周日
}

AppSettings {
  apiKey: string         // Claude API key
  blockedSlots: BlockedSlot[]
  defaultView: 'list' | 'calendar'
}
```

## 6. 技术选型

| 层 | 选型 |
|----|------|
| 框架 | Expo SDK 54 + React Native |
| 语言 | TypeScript |
| 导航 | expo-router (文件路由) |
| 状态管理 | Zustand |
| 持久化 | @react-native-async-storage/async-storage |
| 日历组件 | react-native-calendars |
| AI | Claude API (直连, 不经过服务器) |
| 日期处理 | dayjs |
| ID生成 | uuid |

## 7. 屏幕/路由

| 路由 | 说明 |
|------|------|
| `/` | 首页 — 今日列表视图（重定向到 /list）|
| `/list` | 时间轴列表视图（按天分组）|
| `/calendar` | 周/月日历视图 |
| `/settings` | 设置页 — 占用时段管理、API Key |
| `/chat` | AI输入页 — 聊天式输入生成日程 |

## 8. 组件树

```
App
├── TabNavigator (list / calendar / settings)
│   ├── ListScreen
│   │   ├── DayGroup
│   │   │   └── ScheduleCard
│   │   ├── EmptyState
│   │   └── FAB (跳转 AI 输入)
│   ├── CalendarScreen
│   │   ├── CalendarView (周/月切换)
│   │   ├── ScheduleCard (底部列表)
│   │   └── FAB
│   └── SettingsScreen
│       ├── BlockedSlotList
│       │   └── BlockedSlotCard
│       └── ApiKeyInput
└── ChatScreen (Modal)
    ├── MessageBubble
    ├── TextInput
    └── GenerateButton
```

## 9. AI Prompt 设计

Claude API 将以系统提示词形式接收：
- 用户占用时段
- 当前已有日程（避免冲突）
- 用户输入的文字需求

返回结构化 JSON，每个时段一个日程对象。

## 10. 错误处理

| 场景 | 处理 |
|------|------|
| 网络不可用 | 提示"需要网络连接"，不调用 API |
| Claude API 超时 | 提示"生成失败，请重试" |
| API 返回格式异常 | 降级为简单均匀排布 |
| 无空闲时段可排 | 提示用户调整占用时段 |
| 空输入提交 | 提示输入示例 |
| 未设置 API Key | 引导前往设置页 |
