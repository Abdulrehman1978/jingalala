import { Tabs } from 'expo-router'
import { Text } from 'react-native'

export default function ClientLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#1B4FFF' }}>
      <Tabs.Screen name="index" options={{ title: 'My Filings', tabBarIcon: () => <Text>📁</Text> }} />
      <Tabs.Screen name="invoices" options={{ title: 'Invoices', tabBarIcon: () => <Text>🧾</Text> }} />
      <Tabs.Screen name="notifications" options={{ title: 'Notifications', tabBarIcon: () => <Text>🔔</Text> }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: () => <Text>⚙️</Text> }} />
    </Tabs>
  )
}
