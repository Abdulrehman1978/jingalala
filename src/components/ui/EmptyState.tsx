import { View, Text } from 'react-native'

interface EmptyStateProps {
  icon?: string
  title: string
  description: string
  action?: React.ReactNode
}

export function EmptyState({ icon = '📄', title, description, action }: EmptyStateProps) {
  return (
    <View className="flex-1 items-center justify-center p-8 min-h-[300px]">
      <View className="w-16 h-16 bg-surface border border-border rounded-full items-center justify-center mb-4">
        <Text className="text-2xl">{icon}</Text>
      </View>
      <Text className="text-xl font-bold text-textPrimary text-center mb-2">{title}</Text>
      <Text className="text-base text-textSecondary text-center mb-6 max-w-[280px]">
        {description}
      </Text>
      {action && <View>{action}</View>}
    </View>
  )
}
