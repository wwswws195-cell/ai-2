// app/chat.tsx
import { View, Text, StyleSheet } from 'react-native';
export default function ChatScreen() {
  return <View style={styles.container}><Text style={styles.text}>AI 对话</Text></View>;
}
const styles = StyleSheet.create({ container: { flex: 1, justifyContent: 'center', alignItems: 'center' }, text: { fontSize: 18 } });
