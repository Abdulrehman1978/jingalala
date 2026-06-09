import { View, Text, TouchableOpacity } from 'react-native'
import { useRouter } from 'expo-router'

export default function VerifyScreen() {
  const router = useRouter()

  return (
    <View className="flex-1 bg-white px-6 justify-center items-center">
      {/* Icon */}
      <View className="w-24 h-24 rounded-full bg-blue-50 items-center justify-center mb-8">
        <Text className="text-5xl">📧</Text>
      </View>

      <Text className="text-2xl font-bold text-textPrimary text-center mb-3">
        Check Your Email
      </Text>
      <Text className="text-base text-textSecondary text-center leading-6 mb-10 max-w-xs">
        We've sent a secure login link to your email. Tap the link to sign in to TaxZone.
      </Text>

      <View className="w-full gap-3">
        <TouchableOpacity
          className="border border-border rounded-xl py-3.5 items-center"
          onPress={() => router.replace('/(auth)/login')}
          activeOpacity={0.8}
        >
          <Text className="text-textSecondary font-medium">Use a different email</Text>
        </TouchableOpacity>
      </View>

      <Text className="text-xs text-textSecondary mt-8 text-center">
        Didn't receive an email? Check your spam folder or try again.
      </Text>
    </View>
  )
}
