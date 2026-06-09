import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Image } from 'react-native'
import { useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import Toast from 'react-native-toast-message'
import { MaterialIcons } from '@expo/vector-icons'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function AdminDashboard() {
  const router = useRouter()
  const { signOut } = useAuthStore()

  const { data: stats, isLoading } = useQuery({
    queryKey: ['admin_dashboard_stats'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('admin_dashboard_stats')
        .select('*')
        .single()
      
      if (error && error.code !== 'PGRST116') throw error
      return data || {
        active_engagements: 0,
        overdue_engagements: 0,
        revenue_collected: 0,
        revenue_pending: 0
      }
    }
  })

  // Dummy activity data
  const recentActivity = [
    { id: 1, title: 'New client registered', desc: 'TechFlow Industries Ltd.', time: '10m ago', icon: 'person-add', colorClass: 'bg-primary-container/10', iconColor: '#1b4fff' },
    { id: 2, title: 'Document approved', desc: 'By John Doe - Q3 Tax Return', time: '1h ago', icon: 'check-circle', colorClass: 'bg-success/10', iconColor: '#16A34A' },
    { id: 3, title: 'Audit requested', desc: 'Global Logistics Inc.', time: '3h ago', icon: 'schedule', colorClass: 'bg-warning/10', iconColor: '#F59E0B' },
    { id: 4, title: 'Invoice paid', desc: 'Consultation Fee - ₹1,20,000', time: 'Yesterday', icon: 'receipt-long', colorClass: 'bg-tertiary/10', iconColor: '#932400' },
  ]

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to sign out' })
    }
  }

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {/* TopAppBar */}
      <View className="flex-row justify-between items-center w-full px-container-margin-mobile md:px-container-margin-desktop py-4 shadow-sm bg-surface z-40 relative">
        <View className="flex-row items-center gap-3">
          <View className="w-10 h-10 rounded-full bg-primary-container overflow-hidden justify-center items-center">
            {/* Using a placeholder avatar until profile image upload is supported */}
            <MaterialIcons name="person" size={24} color="#1b4fff" />
          </View>
          <View>
            <Text className="text-headline-lg-mobile font-headline-lg-mobile font-bold text-primary tracking-tight md:text-headline-lg md:font-headline-lg">TAXZONE</Text>
            <Text className="text-body-sm font-body-sm text-text-secondary">Hello, Admin</Text>
          </View>
        </View>
        <TouchableOpacity 
          className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-surface-container-high transition-colors duration-200"
          onPress={handleSignOut}
        >
          <MaterialIcons name="logout" size={24} color="#0038d1" />
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <ScrollView className="flex-1 px-container-margin-mobile md:px-container-margin-desktop py-6">
        <View className="gap-section-gap pb-24">
          
          {/* Stats Grid */}
          <View>
            <Text className="text-headline-sm font-headline-sm text-on-surface mb-4">Overview</Text>
            {isLoading ? (
              <ActivityIndicator color="#1B4FFF" size="large" />
            ) : (
              <View className="gap-gutter md:flex-row">
                {/* Stat Card 1 */}
                <View className="bg-card rounded-2xl p-6 shadow-sm border border-border flex-row items-start justify-between flex-1">
                  <View>
                    <Text className="text-label-md font-label-md text-text-secondary mb-1">Active Engagements</Text>
                    <Text className="text-headline-md font-headline-md text-on-surface">{stats?.active_engagements || 0}</Text>
                  </View>
                  <View className="w-10 h-10 rounded-full bg-primary-fixed flex items-center justify-center">
                    <MaterialIcons name="assignment" size={20} color="#0038d1" />
                  </View>
                </View>

                {/* Stat Card 2 */}
                <View className="bg-card rounded-2xl p-6 shadow-sm border border-border flex-row items-start justify-between flex-1">
                  <View>
                    <Text className="text-label-md font-label-md text-text-secondary mb-1">Pending Revenue</Text>
                    <Text className="text-headline-md font-headline-md text-on-surface">₹{stats?.revenue_pending?.toLocaleString('en-IN') || 0}</Text>
                  </View>
                  <View className="w-10 h-10 rounded-full bg-tertiary-fixed flex items-center justify-center">
                    <MaterialIcons name="payments" size={20} color="#932400" />
                  </View>
                </View>

                {/* Stat Card 3 */}
                <View className="bg-card rounded-2xl p-6 shadow-sm border border-border flex-row items-start justify-between flex-1">
                  <View>
                    <Text className="text-label-md font-label-md text-text-secondary mb-1">Collected Revenue</Text>
                    <Text className="text-headline-md font-headline-md text-on-surface">₹{stats?.revenue_collected?.toLocaleString('en-IN') || 0}</Text>
                  </View>
                  <View className="w-10 h-10 rounded-full bg-secondary-fixed flex items-center justify-center">
                    <MaterialIcons name="group" size={20} color="#00696b" />
                  </View>
                </View>
              </View>
            )}
          </View>

          {/* Quick Action linking to New Client since FAB handles New Engagement */}
          <View>
            <TouchableOpacity 
              className="w-full bg-primary-container p-4 rounded-2xl flex-row items-center justify-center shadow-sm"
              onPress={() => router.push('/(admin)/clients/new')}
            >
              <MaterialIcons name="person-add" size={20} color="#ffffff" />
              <Text className="text-on-primary font-bold text-base ml-2">Register New Client</Text>
            </TouchableOpacity>
          </View>

          {/* Recent Activity */}
          <View>
            <View className="flex-row justify-between items-end mb-4">
              <Text className="text-headline-sm font-headline-sm text-on-surface">Recent Activity</Text>
              <TouchableOpacity>
                <Text className="text-label-md font-label-md text-primary">View All</Text>
              </TouchableOpacity>
            </View>
            <View className="bg-card rounded-2xl shadow-sm border border-border overflow-hidden">
              {recentActivity.map((activity, index) => (
                <TouchableOpacity 
                  key={activity.id}
                  className={`p-4 flex-row items-center gap-4 ${index !== recentActivity.length - 1 ? 'border-b border-border' : ''}`}
                >
                  <View className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 ${activity.colorClass}`}>
                    <MaterialIcons name={activity.icon as any} size={20} color={activity.iconColor} />
                  </View>
                  <View className="flex-1">
                    <Text className="text-body-md font-body-md text-on-surface font-medium" numberOfLines={1}>{activity.title}</Text>
                    <Text className="text-body-sm font-body-sm text-text-secondary" numberOfLines={1}>{activity.desc}</Text>
                  </View>
                  <Text className="text-label-sm font-label-sm text-text-secondary whitespace-nowrap">{activity.time}</Text>
                </TouchableOpacity>
              ))}
            </View>
          </View>
        </View>
      </ScrollView>

      {/* FAB - Create New Engagement */}
      <TouchableOpacity 
        className="absolute bottom-6 right-6 w-14 h-14 bg-primary-container rounded-2xl shadow-md items-center justify-center"
        style={{ zIndex: 50, elevation: 5 }}
        onPress={() => router.push('/(admin)/engagements/new')}
        activeOpacity={0.8}
      >
        <MaterialIcons name="add" size={28} color="#ffffff" />
      </TouchableOpacity>
    </SafeAreaView>
  )
}
