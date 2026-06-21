// app/(tabs)/calendar.tsx
import { View, Text, StyleSheet, FlatList, TouchableOpacity } from 'react-native';
import { useState, useMemo } from 'react';
import { Calendar } from 'react-native-calendars';
import { useStore } from '../../src/store';
import { ScheduleCard } from '../../src/components/ScheduleCard';
import { FAB } from '../../src/components/FAB';
import { getToday } from '../../src/utils';
import type { Theme } from 'react-native-calendars';

// Use inline type to avoid private path import
type MarkedDates = Record<string, { selected?: boolean; selectedColor?: string; marked?: boolean; dotColor?: string }>;

export default function CalendarScreen() {
  const scheduleItems = useStore((s) => s.scheduleItems);
  const [selectedDate, setSelectedDate] = useState(getToday());
  const [viewMode, setViewMode] = useState<'week' | 'month'>('month');

  // Build marked dates
  const markedDates: MarkedDates = useMemo(() => {
    const marks: MarkedDates = {};
    const dateCount: Record<string, number> = {};
    scheduleItems.forEach((i) => {
      dateCount[i.date] = (dateCount[i.date] || 0) + 1;
    });

    Object.entries(dateCount).forEach(([date, count]) => {
      const isSelected = date === selectedDate;
      marks[date] = {
        selected: isSelected,
        selectedColor: isSelected ? '#4A90D9' : undefined,
        marked: !isSelected,
        dotColor: '#4A90D9',
      };
    });

    // Ensure selected date is always marked
    if (!marks[selectedDate]) {
      marks[selectedDate] = { selected: true, selectedColor: '#4A90D9' };
    }

    return marks;
  }, [scheduleItems, selectedDate]);

  // Items for selected date
  const selectedItems = useMemo(() => {
    return scheduleItems
      .filter((i) => i.date === selectedDate)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [scheduleItems, selectedDate]);

  return (
    <View style={styles.container}>
      {/* View Mode Toggle */}
      <View style={styles.toggleRow}>
        <TouchableOpacity
          onPress={() => setViewMode('month')}
          style={[styles.toggleBtn, viewMode === 'month' && styles.toggleBtnActive]}
        >
          <Text style={[styles.toggleText, viewMode === 'month' && styles.toggleTextActive]}>月视图</Text>
        </TouchableOpacity>
        <TouchableOpacity
          onPress={() => setViewMode('week')}
          style={[styles.toggleBtn, viewMode === 'week' && styles.toggleBtnActive]}
        >
          <Text style={[styles.toggleText, viewMode === 'week' && styles.toggleTextActive]}>周视图</Text>
        </TouchableOpacity>
      </View>

      <Calendar
        current={selectedDate}
        onDayPress={(day: { dateString: string }) => setSelectedDate(day.dateString)}
        markedDates={markedDates}
        theme={{
          selectedDayBackgroundColor: '#4A90D9',
          todayTextColor: '#4A90D9',
          arrowColor: '#4A90D9',
          dotColor: '#4A90D9',
          textMonthFontWeight: '600',
        }}
        hideExtraDays={viewMode === 'week'}
        firstDay={1}
        enableSwipeMonths
      />

      {/* Selected Date Items */}
      <View style={styles.listHeader}>
        <Text style={styles.listTitle}>{selectedDate} 日程</Text>
        <Text style={styles.listCount}>{selectedItems.length}项</Text>
      </View>

      {selectedItems.length === 0 ? (
        <View style={styles.empty}>
          <Text style={styles.emptyText}>当天暂无日程</Text>
        </View>
      ) : (
        <FlatList
          data={selectedItems}
          keyExtractor={(item) => item.id}
          renderItem={({ item }) => <ScheduleCard item={item} />}
          contentContainerStyle={{ paddingBottom: 80 }}
        />
      )}

      <FAB />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  toggleRow: { flexDirection: 'row', justifyContent: 'center', paddingVertical: 8, gap: 8, backgroundColor: '#fff' },
  toggleBtn: { paddingHorizontal: 20, paddingVertical: 6, borderRadius: 16, backgroundColor: '#f0f0f0' },
  toggleBtnActive: { backgroundColor: '#4A90D9' },
  toggleText: { fontSize: 13, color: '#666' },
  toggleTextActive: { color: '#fff', fontWeight: '600' },
  listHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingHorizontal: 16, paddingVertical: 12 },
  listTitle: { fontSize: 15, fontWeight: '600', color: '#333' },
  listCount: { fontSize: 12, color: '#999' },
  empty: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  emptyText: { fontSize: 14, color: '#999' },
});
