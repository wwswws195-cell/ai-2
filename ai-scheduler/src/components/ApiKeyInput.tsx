import { View, Text, TextInput, StyleSheet, TouchableOpacity } from 'react-native';
import { useState } from 'react';
import { useStore } from '../store';

export function ApiKeyInput() {
  const apiKey = useStore((s) => s.apiKey);
  const setApiKey = useStore((s) => s.setApiKey);
  const [editing, setEditing] = useState(false);
  const [value, setValue] = useState(apiKey);
  const [showKey, setShowKey] = useState(false);

  const handleSave = () => {
    const trimmed = value.trim();
    if (!trimmed) {
      // Don't save empty key — keep existing
      setValue(apiKey);
      setEditing(false);
      return;
    }
    setApiKey(trimmed);
    setEditing(false);
  };

  if (!editing && apiKey) {
    return (
      <View style={styles.container}>
        <Text style={styles.label}>Claude API Key</Text>
        <View style={styles.row}>
          <Text style={styles.masked}>{apiKey.slice(0, 7)}...{apiKey.slice(-4)}</Text>
          <TouchableOpacity onPress={() => { setValue(apiKey); setEditing(true); }}>
            <Text style={styles.action}>修改</Text>
          </TouchableOpacity>
        </View>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Claude API Key</Text>
      <Text style={styles.hint}>用于调用 AI 生成日程，密钥仅保存在本地</Text>
      <TextInput
        style={styles.input}
        value={value}
        onChangeText={setValue}
        placeholder="sk-ant-..."
        placeholderTextColor="#999"
        secureTextEntry={!showKey}
        autoCapitalize="none"
      />
      <View style={styles.row}>
        <TouchableOpacity onPress={() => setShowKey(!showKey)}>
          <Text style={styles.action}>{showKey ? '隐藏' : '显示'}</Text>
        </TouchableOpacity>
        <TouchableOpacity onPress={handleSave} style={styles.saveBtn}>
          <Text style={styles.saveText}>保存</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { padding: 16, backgroundColor: '#fff', marginBottom: 8, borderRadius: 12, marginHorizontal: 16 },
  label: { fontSize: 16, fontWeight: '600', marginBottom: 4 },
  hint: { fontSize: 12, color: '#999', marginBottom: 8 },
  input: { borderWidth: 1, borderColor: '#ddd', borderRadius: 8, padding: 12, fontSize: 14, color: '#333' },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginTop: 8 },
  masked: { fontSize: 14, color: '#666', fontFamily: 'monospace' },
  action: { fontSize: 14, color: '#4A90D9' },
  saveBtn: { backgroundColor: '#4A90D9', paddingHorizontal: 16, paddingVertical: 8, borderRadius: 6 },
  saveText: { color: '#fff', fontSize: 14, fontWeight: '600' },
});
