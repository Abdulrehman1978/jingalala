import { useState } from 'react'
import {
  View, Text, TextInput, TouchableOpacity,
  KeyboardAvoidingView, Platform, ActivityIndicator
} from 'react-native'
import { useRouter } from 'expo-router'
import Toast from 'react-native-toast-message'
import { supabase } from '@/lib/supabase'
import { MaterialIcons } from '@expo/vector-icons'

export default function LoginScreen() {
  const [email, setEmail] = useState('')
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  const handleLogin = async () => {
    if (!email.trim()) {
      Toast.show({ type: 'error', text1: 'Please enter your email address' })
      return
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
    if (!emailRegex.test(email)) {
      Toast.show({ type: 'error', text1: 'Invalid email address' })
      return
    }

    try {
      setLoading(true)
      const { error } = await supabase.auth.signInWithOtp({
        email: email.trim().toLowerCase(),
        options: {
          emailRedirectTo: 'taxzone://(auth)/verify',
        },
      })

      if (error) throw error

      router.push('/(auth)/verify')
    } catch (error: unknown) {
      const message = error instanceof Error ? error.message : 'Failed to send login link'
      Toast.show({ type: 'error', text1: 'Login failed', text2: message })
    } finally {
      setLoading(false)
    }
  }

  return (
    <KeyboardAvoidingView
      className="bg-surface flex-1"
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
    >
      <View className="flex-1 justify-center items-center p-container-margin-mobile md:p-container-margin-desktop">
        {/* Contextual Decorative Elements */}
        <View className="absolute inset-0 pointer-events-none z-0 overflow-hidden" pointerEvents="none">
          <View className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] bg-surface-variant/30 rounded-full blur-3xl" />
          <View className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] bg-surface-container-high/40 rounded-full blur-3xl" />
        </View>

        <View className="w-full max-w-md bg-card rounded-2xl shadow-sm border border-border p-8 md:p-10 flex flex-col gap-section-gap z-10">
          {/* Header Section */}
          <View className="items-center flex flex-col gap-element-gap">
            <Text className="text-headline-xl font-headline-xl text-primary tracking-tight">TAXZONE</Text>
            <View className="flex flex-col gap-2 items-center">
              <Text className="text-headline-md font-headline-md text-on-surface">Welcome back</Text>
              <Text className="text-body-md font-body-md text-text-secondary text-center">
                Enter your email to receive a secure login link.
              </Text>
            </View>
          </View>

          {/* Form Section */}
          <View className="flex flex-col gap-element-gap w-full">
            <View className="flex flex-col gap-base">
              <Text className="text-label-md font-label-md text-on-surface mb-2">Email Address</Text>
              <View className="relative flex-row items-center">
                <View className="absolute left-3 z-10">
                  <MaterialIcons name="mail" size={20} color="#747688" />
                </View>
                <TextInput
                  className="flex-1 pl-10 pr-4 py-3 rounded-lg border border-border bg-surface-container-lowest text-body-md font-body-md text-on-surface"
                  placeholder="name@company.com"
                  placeholderTextColor="#747688"
                  keyboardType="email-address"
                  autoCapitalize="none"
                  autoCorrect={false}
                  value={email}
                  onChangeText={setEmail}
                  onSubmitEditing={handleLogin}
                  returnKeyType="send"
                  editable={!loading}
                />
              </View>
            </View>

            <TouchableOpacity
              className="w-full bg-primary-container py-3 px-4 rounded-lg flex-row items-center justify-center gap-2 mt-4"
              onPress={handleLogin}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#ffffff" />
              ) : (
                <>
                  <Text className="text-on-primary text-label-md font-label-md">Send Secure Magic Link</Text>
                  <MaterialIcons name="arrow-forward" size={18} color="#ffffff" />
                </>
              )}
            </TouchableOpacity>
          </View>

          {/* Footer Section */}
          <View className="items-center flex flex-col gap-2 pt-4 border-t border-border mt-6">
            <Text className="text-body-sm font-body-sm text-text-secondary">No password needed.</Text>
            <TouchableOpacity onPress={() => {}}>
              <Text className="text-label-sm font-label-sm text-primary">Contact Support</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  )
}
