import { View, Text, TouchableOpacity } from 'react-native'

interface SectionHeaderProps {
  title: string
  subtitle?: string
  action?: {
    label: string
    onPress: () => void
    icon?: string
  }
}

export function SectionHeader({ title, subtitle, action }: SectionHeaderProps) {
  return (
    <View className="flex-row items-end justify-between mb-4">
      <View className="flex-1 pr-4">
        <Text className="text-xl font-bold text-textPrimary">{title}</Text>
        {subtitle && (
          <Text className="text-sm text-textSecondary mt-1">{subtitle}</Text>
        )}
      </View>
      {action && (
        <TouchableOpacity
          className="flex-row items-center bg-blue-50 px-3 py-1.5 rounded-lg"
          onPress={action.onPress}
          activeOpacity={0.7}
        >
          {action.icon && <Text className="mr-1.5 text-sm">{action.icon}</Text>}
          <Text className="text-primary font-medium text-sm">{action.label}</Text>
        </TouchableOpacity>
      )}
    </View>
  )
}
