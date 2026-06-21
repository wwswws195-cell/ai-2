import { View, Text, StyleSheet, ScrollView, TouchableOpacity, TextInput, Alert } from 'react-native';
import { useState } from 'react';
import { useStore } from '../../src/store';
import { generateId } from '../../src/utils';
import { ApiKeyInput } from '../../src/components/ApiKeyInput';
import { BlockedSlotCard } from '../../src/components/BlockedSlotCard';
import { BlockedSlot } from '../../src/types';
import { Ionicons } from '@expo/vector-icons';

const DAY_OPTIONS = [
  { value: 0, label: '日' },
  { value: 1, label: '一' },
  { value: 2, label: '二' },
  { value: 3, label: '三' },
  { value: 4, label: '四' },
  { value: 5, label: '五' },
  { value: 6, label: '六' },
];

export default function SettingsScreen() {
  const blockedSlots = useStore((s) => s.blockedSlots);
  const addBlockedSlot = useStore((s) => s.addBlockedSlot);

  const [showForm, setShowForm] = useState(false);
  const [name, setName] = useState('');
  const [startHour, setStartHour] = useState('9');
  const [endHour, setEndHour] = useState('18');
  const [selectedDays, setSelectedDays] = useState<number[]>([1, 2, 3, 4, 5]);

  const toggleDay = (day: number) => {
    setSelectedDays((prev) =>
      prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()
    );
  };

  const handleAdd = () => {
    if (!name.trim()) { Alert.alert('提示', '请输入时段名称'); return; }
    const sh = parseInt(startHour);
    const eh = parseInt(endHour);
    if (isNaN(sh) || isNaN(eh) || sh >= eh) { Alert.alert('提示', '时间范围不合法'); return; }
    if (selectedDays.length === 0) { Alert.alert('提示', '请至少选择一天'); return; }

    const slot: BlockedSlot = {
      id: generateId(),
      name: name.trim(),
      startHour: sh,
      endHour: eh,
      daysOfWeek: selectedDays,
    };
    addBlockedSlot(slot);
    setName('');
    setStartHour('9');
    setEndHour('18');
    setSelectedDays([1, 2, 3, 4, 5]);
    setShowForm(false);
  };

  return (
    <ScrollView style={styles.container}>
      {/* API Key Section */}
      <Text style={styles.sectionTitle}>AI 设置</Text>
      <ApiKeyInput />

      {/* Blocked Slots Section */}
      <Text style={styles.sectionTitle}>占用时段</Text>
      <Text style={styles.sectionHint}>标记每天的固定占用的时间段（如上班），AI 将避开这些时间</Text>

      {blockedSlots.map((slot) => (
        <BlockedSlotCard key={slot.id} slot={slot} />
      ))}

      {showForm ? (
        <View style={styles.form}>
          <Text style={styles.formLabel}>时段名称</Text>
          <TextInput style={styles.input} value={name} onChangeText={setName} placeholder="如：上班时间" placeholderTextColor="#999" />
          <View style={styles.timeRow}>
            <View style={styles.timeCol}>
              <Text style={styles.formLabel}>开始</Text>
              <TextInput style={styles.input} value={startHour} onChangeText={setStartHour} keyboardType="numeric" placeholder="9" placeholderTextColor="#999" />
            </View>
            <Text style={styles.timeSep}>—</Text>
            <View style={styles.timeCol}>
              <Text style={styles.formLabel}>结束</Text>
              <TextInput style={styles.input} value={endHour} onChangeText={setEndHour} keyboardType="numeric" placeholder="18" placeholderTextColor="#999" />
            </View>
          </View>
          <Text style={styles.formLabel}>重复日</Text>
          <View style={styles.dayRow}>
            {DAY_OPTIONS.map((d) => (
              <TouchableOpacity
                key={d.value}
                onPress={() => toggleDay(d.value)}
                style={[styles.dayChip, selectedDays.includes(d.value) && styles.dayChipActive]}
              >
                <Text style={[styles.dayText, selectedDays.includes(d.value) && styles.dayTextActive]}>{d.label}</Text>
              </TouchableOpacity>
            ))}
          </View>
          <View style={styles.formActions}>
            <TouchableOpacity onPress={() => setShowForm(false)} style={styles.cancelBtn}>
              <Text style={styles.cancelText}>取消</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={handleAdd} style={styles.addBtn}>
              <Text style={styles.addText}>添加</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : (
        <TouchableOpacity onPress={() => setShowForm(true)} style={styles.addSlotBtn}>
          <Ionicons name="add-circle-outline" size={20} color="#4A90D9" />
          <Text style={styles.addSlotText}>添加上班/占用时段</Text>
        </TouchableOpacity>
      )}

      <View style={{ height: 40 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  sectionTitle: { fontSize: 18, fontWeight: '700', marginTop: 20, marginBottom: 4, marginLeft: 16, color: '#333' },
  sectionHint: { fontSize: 12, color: '#999', marginBottom: 8, marginLeft: 16 },
  form: { backgroundColor: '#fff', margin: 16, padding: 16, borderRadius: 12 },
  formLabel: { fontSize: 14, fontWeight: '600', color: '#333', marginBottom: 4, marginTop: 8 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 10, fontSize: 14, color: '#333' },
  timeRow: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  timeCol: { flex: 1 },
  timeSep: { marginTop: 24, color: '#999' },
  dayRow: { flexDirection: 'row', gap: 6, marginTop: 4 },
  dayChip: { width: 36, height: 36, borderRadius: 18, borderWidth: 1, borderColor: '#ddd', justifyContent: 'center', alignItems: 'center' },
  dayChipActive: { backgroundColor: '#4A90D9', borderColor: '#4A90D9' },
  dayText: { fontSize: 13, color: '#666' },
  dayTextActive: { color: '#fff' },
  formActions: { flexDirection: 'row', justifyContent: 'flex-end', marginTop: 16, gap: 12 },
  cancelBtn: { paddingHorizontal: 16, paddingVertical: 8 },
  cancelText: { color: '#999', fontSize: 14 },
  addBtn: { backgroundColor: '#4A90D9', paddingHorizontal: 20, paddingVertical: 8, borderRadius: 6 },
  addText: { color: '#fff', fontSize: 14, fontWeight: '600' },
  addSlotBtn: { flexDirection: 'row', alignItems: 'center', justifyContent: 'center', paddingVertical: 16, marginHorizontal: 16, borderWidth: 1, borderColor: '#4A90D9', borderStyle: 'dashed', borderRadius: 12 },
  addSlotText: { color: '#4A90D9', fontSize: 14, marginLeft: 6 },
});
