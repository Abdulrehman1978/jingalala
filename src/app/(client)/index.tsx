import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import Toast from 'react-native-toast-message'
import { MaterialIcons } from '@expo/vector-icons'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState } from '@/components/ui/EmptyState'

export default function ClientDashboard() {
  const router = useRouter()
  const { session, signOut } = useAuthStore()

  const { data: engagements, isLoading } = useQuery({
    queryKey: ['client_engagements'],
    queryFn: async () => {
      // RLS automatically restricts this to the current client's engagements
      const { data, error } = await supabase
        .from('engagements')
        .select(`
          id,
          status,
          financial_year,
          period,
          due_date,
          services (name)
        `)
        .order('created_at', { ascending: false })
      
      if (error) throw error
      return data
    },
    enabled: !!session?.user.id
  })

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-[#F59E0B]/10 text-[#F59E0B]' // warning
      case 'in_progress': return 'bg-[#0038d1]/10 text-[#0038d1]' // primary
      case 'completed': return 'bg-[#16A34A]/10 text-[#16A34A]' // success
      case 'cancelled': return 'bg-[#DC2626]/10 text-[#DC2626]' // danger
      default: return 'bg-[#e2e7ff] text-[#434656]' // surface-container-high
    }
  }

  const getStatusLabel = (status: string) => {
    return status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())
  }

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to sign out' })
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {/* Top App Bar */}
      <View className="flex-row justify-between items-center w-full px-container-margin-mobile md:px-container-margin-desktop py-4 shadow-sm bg-surface z-50 border-b border-border">
        <View className="flex-row items-center gap-4">
          <View className="w-10 h-10 rounded-full bg-primary-container items-center justify-center overflow-hidden">
            <MaterialIcons name="person" size={24} color="#001257" />
          </View>
          <Text className="text-headline-md font-headline-md font-bold text-primary tracking-tight hidden md:flex">
            TAXZONE
          </Text>
        </View>
        <View className="flex-row items-center gap-4">
          <TouchableOpacity className="p-2 text-on-surface-variant hover:text-primary transition-colors duration-200 rounded-full flex items-center justify-center">
            <MaterialIcons name="notifications" size={24} color="#434656" />
          </TouchableOpacity>
          <TouchableOpacity 
            className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-surface-container-high transition-colors text-on-surface"
            onPress={handleSignOut}
          >
            <MaterialIcons name="logout" size={24} color="#0038d1" />
          </TouchableOpacity>
        </View>
      </View>

      <ScrollView className="flex-1 w-full max-w-7xl mx-auto px-container-margin-mobile md:px-container-margin-desktop py-8 md:py-12">
        <View className="flex-col gap-section-gap pb-32">
          
          {/* Page Header */}
          <View className="flex-row justify-between items-end">
            <View>
              <Text className="text-headline-lg-mobile md:text-headline-xl font-headline-lg-mobile md:font-headline-xl text-on-surface">
                Your Tax Workspace
              </Text>
              <Text className="text-body-lg font-body-lg text-text-secondary mt-2">
                Manage your filings and documents securely.
              </Text>
            </View>
            <TouchableOpacity className="w-10 h-10 rounded-full bg-surface-container-high text-primary hover:bg-primary transition-colors flex items-center justify-center">
              <MaterialIcons name="help" size={24} color="#0038d1" />
            </TouchableOpacity>
          </View>

          {/* Active Services List */}
          <View>
            {isLoading ? (
              <View className="h-64 items-center justify-center">
                <ActivityIndicator color="#0038d1" size="large" />
              </View>
            ) : engagements?.length === 0 ? (
              <EmptyState 
                icon="📋"
                title="No active services"
                description="You don't have any pending filings or active services with the firm yet."
              />
            ) : (
              <View className="gap-6">
                {engagements?.map((eng) => (
                  <TouchableOpacity
                    key={eng.id}
                    className="bg-card shadow-sm rounded-2xl border border-border p-6 md:p-8 flex-col gap-6 relative overflow-hidden group hover:shadow-md transition-shadow"
                    activeOpacity={0.8}
                    onPress={() => router.push(`/(client)/engagements/${eng.id}` as any)}
                  >
                    <View className="flex-row justify-between items-start z-10 relative">
                      <View className="flex-1">
                        <View className="flex-row flex-wrap items-center gap-3 mb-2">
                          <View className={`px-3 py-1 rounded-full ${getStatusColor(eng.status)}`}>
                            <Text className="text-label-sm font-label-sm uppercase tracking-wider" style={{ color: 'inherit' }}>
                              {getStatusLabel(eng.status)}
                            </Text>
                          </View>
                          {eng.due_date && (
                            <Text className={`text-body-sm font-body-sm ${new Date(eng.due_date) < new Date() && eng.status !== 'completed' ? 'text-[#DC2626] font-medium' : 'text-text-secondary'}`}>
                              Due: {new Date(eng.due_date).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}
                            </Text>
                          )}
                        </View>
                        <Text className="text-headline-md font-headline-md text-on-surface mt-1">
                          {(eng.services as any)?.name} {eng.financial_year ? `- FY ${eng.financial_year}` : ''}
                        </Text>
                        {eng.period && (
                          <Text className="text-body-md font-body-md text-text-secondary mt-1">
                            Period: {eng.period}
                          </Text>
                        )}
                      </View>
                      
                      <View className="hidden md:flex w-16 h-16 rounded-xl bg-surface-container-high items-center justify-center">
                        <MaterialIcons name="receipt-long" size={32} color="#0038d1" />
                      </View>
                    </View>

                    {eng.status === 'pending' && (
                      <View className="bg-primary/5 border border-primary/20 rounded-lg p-4 flex-row items-center justify-between mt-2">
                        <View className="flex-row items-center gap-3">
                          <MaterialIcons name="info-outline" size={20} color="#0038d1" />
                          <Text className="text-primary font-medium text-sm">Action Required: Documents needed</Text>
                        </View>
                        <MaterialIcons name="arrow-forward" size={20} color="#0038d1" />
                      </View>
                    )}
                  </TouchableOpacity>
                ))}
              </View>
            )}
          </View>

        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
