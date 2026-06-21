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
