import { Tabs } from 'expo-router'
import { Text } from 'react-native'

export default function ConsultantLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false, tabBarActiveTintColor: '#1B4FFF' }}>
      <Tabs.Screen name="index" options={{ title: 'Tasks', tabBarIcon: () => <Text>✅</Text> }} />
      <Tabs.Screen name="clients/index" options={{ title: 'Clients', tabBarIcon: () => <Text>👥</Text> }} />
      <Tabs.Screen name="notifications" options={{ title: 'Notifications', tabBarIcon: () => <Text>🔔</Text> }} />
    </Tabs>
  )
}
