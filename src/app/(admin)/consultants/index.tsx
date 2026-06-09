import { View, Text, SafeAreaView } from 'react-native'
import { EmptyState } from '@/components/ui/EmptyState'

export default function ConsultantsScreen() {
  return (
    <SafeAreaView className="flex-1 bg-surface">
      <View className="px-6 pt-12 pb-6 bg-primary">
        <Text className="text-3xl font-bold text-white">Staff Management</Text>
      </View>
      <View className="flex-1 p-6 justify-center">
        <EmptyState 
          icon="🧑‍💼"
          title="Coming Soon"
          description="The staff and consultant management dashboard is currently under development. Check back soon!"
        />
      </View>
    </SafeAreaView>
  )
}
