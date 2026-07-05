# AI日程计划 (AI Scheduler)

AI 驱动的智能日程规划 App — 用自然语言生成每日安排。

## 功能

- **AI 日程生成** — 输入"下周每天跑步 30 分钟"，自动排入日历
- **自然语言理解** — 支持时间、频率、活动等模糊语义解析
- **智能避让** — 设置固定占用时段（上班/上课），AI 自动跳过
- **双引擎** — AI 不可用时自动降级为本地排布算法
- **日历视图** — 月/周切换，直观查看每日安排
- **列表视图** — 14 天日程一览
- **本地持久化** — 数据保存在设备，支持离线使用

## 技术栈

| 层 | 技术 |
|---|---|
| 框架 | React Native 0.85 + Expo SDK 56 |
| 路由 | expo-router |
| 状态管理 | Zustand 5 |
| 持久化 | AsyncStorage |
| 日历组件 | react-native-calendars |
| AI 引擎 | DeepSeek API (兼容 OpenAI 格式) |
| 语言 | TypeScript 6 |

## 开始使用

```bash
# 安装依赖
npm install

# 启动 web 版
npm run web

# 启动 Android
npm run android

# 运行测试
npm test
```

## 配置

1. 打开 App → 设置页面
2. 输入 DeepSeek API Key（支持 `sk-` 格式密钥）
3. 设置每日固定占用时段（如有）
4. 返回首页，点击右下角 ✨ 按钮开始生成

## 项目结构

```
ai-scheduler/
├── app/                    # expo-router 页面
│   ├── (tabs)/
│   │   ├── list.tsx        # 列表视图
│   │   ├── calendar.tsx    # 日历视图
│   │   └── settings.tsx    # 设置页
│   ├── chat.tsx            # AI 对话页
│   └── _layout.tsx         # 根布局
├── src/
│   ├── components/         # UI 组件
│   │   ├── ScheduleCard.tsx
│   │   ├── DayGroup.tsx
│   │   ├── EmptyState.tsx
│   │   ├── FAB.tsx
│   │   ├── ApiKeyInput.tsx
│   │   └── BlockedSlotCard.tsx
│   ├── claude.ts           # DeepSeek AI 调用
│   ├── scheduler.ts        # 本地回退排布算法
│   ├── store.ts            # Zustand 状态管理
│   ├── types.ts            # 类型定义
│   └── utils.ts            # 工具函数
└── __tests__/              # 测试
```

## 如何工作

1. **用户输入** 自然语言需求，例如"这周一到周五每晚学习 1 小时"
2. **AI 引擎** 调用 DeepSeek API，通过 function calling 返回结构化日程
3. **回退策略** 若 AI 不可用，本地算法从输入中提取时长和活动，在可用时段内排布
4. **冲突检测** 自动避开已设置的占用时段和已有日程
5. **持久存储** 所有日程通过 AsyncStorage 本地保存

## 平台

- Android
- Web (PWA)
- iOS (需自行构建)
