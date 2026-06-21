// app/(tabs)/list.tsx
import { View, StyleSheet, FlatList, Text } from 'react-native';
import { useMemo } from 'react';
import { useStore } from '../../src/store';
import { DayGroup } from '../../src/components/DayGroup';
import { EmptyState } from '../../src/components/EmptyState';
import { FAB } from '../../src/components/FAB';
import { getToday } from '../../src/utils';
import dayjs from 'dayjs';

const DAYS_TO_SHOW = 14;

export default function ListScreen() {
  const scheduleItems = useStore((s) => s.scheduleItems);
  const _hydrated = useStore((s) => s._hydrated);

  const dayGroups = useMemo(() => {
    const today = getToday();
    const end = dayjs().add(DAYS_TO_SHOW, 'day').format('YYYY-MM-DD');
    const dates: string[] = [];
    let current = dayjs(today);
    while (current.format('YYYY-MM-DD') <= end) {
      dates.push(current.format('YYYY-MM-DD'));
      current = current.add(1, 'day');
    }

    return dates
      .map((date) => ({
        date,
        items: scheduleItems
          .filter((i) => i.date === date)
          .sort((a, b) => a.startTime.localeCompare(b.startTime)),
      }))
      .filter((g) => g.items.length > 0);
  }, [scheduleItems]);

  if (!_hydrated) {
    return (
      <View style={styles.loading}>
        <Text style={{ color: '#999' }}>加载中...</Text>
      </View>
    );
  }

  if (dayGroups.length === 0) {
    return (
      <View style={styles.container}>
        <EmptyState />
        <FAB />
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <FlatList
        data={dayGroups}
        keyExtractor={(item) => item.date}
        renderItem={({ item }) => <DayGroup date={item.date} items={item.items} />}
        contentContainerStyle={{ paddingTop: 4, paddingBottom: 80 }}
        showsVerticalScrollIndicator={false}
      />
      <FAB />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  loading: { flex: 1, justifyContent: 'center', alignItems: 'center' },
});
