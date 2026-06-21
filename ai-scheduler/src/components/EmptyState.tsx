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
