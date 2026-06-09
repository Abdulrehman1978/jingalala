import { Tabs } from 'expo-router'
import { Text } from 'react-native'

export default function AdminLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#1B4FFF' }}>
      <Tabs.Screen name="index" options={{ title: 'Dashboard', tabBarIcon: () => <Text>📊</Text> }} />
      <Tabs.Screen name="clients/index" options={{ title: 'Clients', tabBarIcon: () => <Text>👥</Text> }} />
      <Tabs.Screen name="consultants/index" options={{ title: 'Staff', tabBarIcon: () => <Text>🧑‍💼</Text> }} />
      <Tabs.Screen name="invoices/index" options={{ title: 'Invoices', tabBarIcon: () => <Text>🧾</Text> }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: () => <Text>⚙️</Text> }} />
    </Tabs>
  )
}
