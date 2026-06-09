import { View, Text, SafeAreaView, TouchableOpacity } from 'react-native'
import { EmptyState } from '@/components/ui/EmptyState'
import { useAuthStore } from '@/stores/auth'
import Toast from 'react-native-toast-message'

export default function AdminSettings() {
  const { signOut } = useAuthStore()

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to sign out' })
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-surface">
      <View className="px-6 pt-12 pb-6 bg-primary">
        <Text className="text-3xl font-bold text-white">Settings</Text>
      </View>
      
      <View className="p-6 pb-2">
        <TouchableOpacity 
          className="bg-white border border-red-200 rounded-xl p-4 flex-row items-center justify-between"
          onPress={handleSignOut}
        >
          <Text className="text-red-600 font-bold text-lg">Sign Out</Text>
          <Text className="text-red-600">🚪</Text>
        </TouchableOpacity>
      </View>

      <View className="flex-1 p-6 pt-0 justify-center">
        <EmptyState 
          icon="⚙️"
          title="Firm Settings"
          description="Firm configuration and preference settings are coming soon!"
        />
      </View>
    </SafeAreaView>
  )
}
