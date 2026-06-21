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
