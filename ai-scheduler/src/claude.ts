// src/claude.ts
import { GenerateParams, ScheduleItem, ScheduleInput } from './types';
import { generateId } from './utils';

const DEEPSEEK_API_URL = 'https://api.deepseek.com/v1/chat/completions';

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

  const response = await fetch(DEEPSEEK_API_URL, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`,
    },
    body: JSON.stringify({
      model: 'deepseek-chat',
      max_tokens: 4096,
      messages: [
        { role: 'system', content: systemPrompt },
        { role: 'user', content: userInput },
      ],
      tools: [
        {
          type: 'function',
          function: {
            name: 'create_schedule',
            description: '创建日程安排',
            parameters: {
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
        },
      ],
    }),
  });

  if (!response.ok) {
    const errorText = await response.text();
    throw new Error(`API请求失败 (${response.status}): ${errorText}`);
  }

  const data = await response.json();

  // DeepSeek: 提取 tool_calls 中的结构化结果
  const toolCall = data.choices?.[0]?.message?.tool_calls?.find(
    (c: any) => c.function?.name === 'create_schedule'
  );
  if (!toolCall) {
    throw new Error('AI返回格式异常，请重试');
  }

  const args = JSON.parse(toolCall.function.arguments);
  if (!args?.items || !Array.isArray(args.items)) {
    throw new Error('AI返回格式异常，请重试');
  }

  return args.items.map((item: ScheduleInput) => ({
    id: generateId(),
    title: item.title,
    description: userInput,
    startTime: item.startTime,
    endTime: item.endTime,
    date: item.date,
    isAiGenerated: true,
  }));
}
