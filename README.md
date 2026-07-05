# AI Scheduler — AI 驱动的自然语言日程规划 App

[![TypeScript](https://img.shields.io/badge/TypeScript-5.6-blue)](https://www.typescriptlang.org/)
[![React Native](https://img.shields.io/badge/React_Native-0.85-61dafb)](https://reactnative.dev/)
[![Expo](https://img.shields.io/badge/Expo-SDK_56-black)](https://expo.dev/)
[![License](https://img.shields.io/badge/License-MIT-green)](LICENSE)

> 用自然语言输入"这周每天早上跑步半小时"，AI 自动生成一周日程，智能避让繁忙时段。

## 功能亮点

- 🗣️ **自然语言输入** — 直接说出需求，无需手动逐条添加
- 🧠 **AI 智能排程** — 接入 DeepSeek Chat API，通过 Function Calling 生成结构化日程
- 🔄 **双引擎降级** — API 不可用时自动切换本地规则引擎，离线也能用
- ⚡ **冲突智能避让** — 自动避开上班时间、已有日程，运动类排早晨、学习类排晚间
- 📅 **多视图切换** — 日视图 / 周视图 / 日历列表
- 💾 **离线持久化** — AsyncStorage 本地存储，数据不丢失

## 技术栈

| 层级 | 技术 |
|------|------|
| 框架 | React Native 0.85 / Expo SDK 56 |
| 语言 | TypeScript 6 |
| AI 引擎 | DeepSeek Chat API（Function Calling / Tool Use） |
| 本地引擎 | 正则提取 + 贪心算法时间分配 |
| 状态管理 | Zustand 5 |
| 持久化 | AsyncStorage |

## 架构

```
用户输入 -> API可用? -> [Yes] DeepSeek Function Calling
                      -> [No]  本地规则引擎
                              -> 冲突检测 & 智能避让
                              -> Zustand Store -> AsyncStorage
                              -> UI 日/周/列表视图
```

## 快速开始

```bash
git clone https://github.com/wwswws195-cell/ai-scheduler.git
cd ai-scheduler
npm install
npx expo start
```

首次使用需填入 DeepSeek API Key。

## 项目结构

```
src/
├── claude.ts        # DeepSeek API & Function Calling
├── scheduler.ts     # 本地规则引擎（离线降级）
├── store.ts         # Zustand + AsyncStorage 持久化
├── types.ts         # TypeScript 类型定义
├── utils.ts         # 工具函数
└── components/      # UI 组件
    ├── ApiKeyInput.tsx
    ├── BlockedSlotCard.tsx
    ├── DayGroup.tsx
    ├── EmptyState.tsx
    ├── FAB.tsx
    └── ScheduleCard.tsx
```

## License

MIT
