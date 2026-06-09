import { View, Text, TouchableOpacity } from 'react-native'
import { useAuthStore } from '@/stores/auth'
import Toast from 'react-native-toast-message'

export default function ClientSettings() {
  const { signOut } = useAuthStore()

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to sign out' })
    }
  }

  return (
    <View className="flex-1 bg-surface px-6 pt-16">
      <Text className="text-2xl font-bold text-textPrimary mb-8">Settings</Text>

      <TouchableOpacity
        className="bg-white border border-border rounded-xl px-4 py-4 mb-3"
        onPress={handleSignOut}
        activeOpacity={0.8}
      >
        <Text className="text-danger font-semibold text-base">Sign Out</Text>
      </TouchableOpacity>
    </View>
  )
}
