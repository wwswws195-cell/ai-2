// __tests__/claude.test.ts
import { generateSchedule } from '../src/claude';

const mockFetch = jest.fn();
global.fetch = mockFetch as any;

describe('generateSchedule', () => {
  beforeEach(() => {
    mockFetch.mockReset();
  });

  it('parses valid DeepSeek tool_calls response', async () => {
    mockFetch.mockResolvedValueOnce({
      ok: true,
      json: () => Promise.resolve({
        choices: [
          {
            message: {
              role: 'assistant',
              content: '好的，我来为您安排。',
              tool_calls: [
                {
                  id: 'call_001',
                  type: 'function',
                  function: {
                    name: 'create_schedule',
                    arguments: JSON.stringify({
                      items: [
                        { title: '晨跑', date: '2026-06-22', startTime: '07:00', endTime: '07:30' },
                      ],
                    }),
                  },
                },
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
      json: () => Promise.resolve({ choices: [{ message: { content: 'no tools' } }] }),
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
