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
