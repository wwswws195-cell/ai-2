import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { BlockedSlot } from '../types';
import { useStore } from '../store';

const DAY_NAMES = ['日', '一', '二', '三', '四', '五', '六'];

export function BlockedSlotCard({ slot }: { slot: BlockedSlot }) {
  const removeBlockedSlot = useStore((s) => s.removeBlockedSlot);

  return (
    <View style={styles.card}>
      <View style={styles.info}>
        <Text style={styles.name}>{slot.name}</Text>
        <Text style={styles.time}>
          {String(slot.startHour).padStart(2, '0')}:00 - {String(slot.endHour).padStart(2, '0')}:00
        </Text>
        <Text style={styles.days}>
          每周{slot.daysOfWeek.map((d) => DAY_NAMES[d]).join('、')}
        </Text>
      </View>
      <TouchableOpacity onPress={() => removeBlockedSlot(slot.id)} style={styles.deleteBtn}>
        <Text style={styles.deleteText}>删除</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  card: { flexDirection: 'row', alignItems: 'center', padding: 12, backgroundColor: '#fff', borderRadius: 10, marginBottom: 8, marginHorizontal: 16 },
  info: { flex: 1 },
  name: { fontSize: 15, fontWeight: '600', color: '#333' },
  time: { fontSize: 13, color: '#666', marginTop: 2 },
  days: { fontSize: 12, color: '#999', marginTop: 2 },
  deleteBtn: { paddingHorizontal: 12, paddingVertical: 6 },
  deleteText: { color: '#E74C3C', fontSize: 14 },
});
