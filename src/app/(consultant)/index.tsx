import { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, TextInput, Platform, useWindowDimensions } from 'react-native'
import { useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import Toast from 'react-native-toast-message'
import { MaterialIcons } from '@expo/vector-icons'
import { SafeAreaView } from 'react-native-safe-area-context'
import { EmptyState } from '@/components/ui/EmptyState'

export default function ConsultantDashboard() {
  const router = useRouter()
  const { session, signOut } = useAuthStore()
  const { width } = useWindowDimensions()
  const [searchQuery, setSearchQuery] = useState('')

  const { data: engagements, isLoading } = useQuery({
    queryKey: ['consultant_engagements', session?.user.id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('engagements')
        .select(`
          id,
          status,
          financial_year,
          period,
          due_date,
          services (name),
          clients (business_name)
        `)
        .eq('consultant_id', session!.user.id)
        .order('created_at', { ascending: false })
      
      if (error) throw error
      return data
    },
    enabled: !!session?.user.id
  })

  const handleSignOut = async () => {
    try {
      await signOut()
    } catch {
      Toast.show({ type: 'error', text1: 'Failed to sign out' })
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending_documents': return 'bg-[#F59E0B]/10' // bg-warning/10
      case 'in_progress': return 'bg-[#0038d1]/10' // bg-primary/10
      case 'completed': return 'bg-[#16A34A]/10' // bg-success/10
      case 'cancelled': return 'bg-[#DC2626]/10' // bg-danger/10
      default: return 'bg-[#e2e7ff]' // bg-surface-container-high
    }
  }

  const getStatusTextColor = (status: string) => {
    switch (status) {
      case 'pending_documents': return 'text-[#F59E0B]' // text-warning
      case 'in_progress': return 'text-[#0038d1]' // text-primary
      case 'completed': return 'text-[#16A34A]' // text-success
      case 'cancelled': return 'text-[#DC2626]' // text-danger
      default: return 'text-[#434656]' // text-on-surface-variant
    }
  }

  const getStatusDotColor = (status: string) => {
    switch (status) {
      case 'pending_documents': return 'bg-[#F59E0B]'
      case 'in_progress': return 'bg-[#0038d1]'
      case 'completed': return 'bg-[#16A34A]'
      case 'cancelled': return 'bg-[#DC2626]'
      default: return 'bg-[#434656]'
    }
  }

  const getStatusLabel = (status: string) => {
    return status.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())
  }

  const formatDueDate = (dateString: string | null) => {
    if (!dateString) return 'No due date'
    const date = new Date(dateString)
    return `Due: ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`
  }

  const filteredEngagements = engagements?.filter(eng => {
    const term = searchQuery.toLowerCase()
    return (
      (eng.clients as any)?.business_name?.toLowerCase().includes(term) ||
      (eng.services as any)?.name?.toLowerCase().includes(term)
    )
  })

  // Calculate grid styling based on window width
  const isDesktop = width >= 768
  const cardWidth = isDesktop ? (width > 1024 ? '32%' : '48%') : '100%'

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {/* Top App Bar */}
      <View className="flex-row justify-between items-center w-full px-container-margin-mobile md:px-container-margin-desktop py-4 shadow-sm bg-surface z-50 border-b border-border">
        <View className="flex-row items-center gap-4">
          <View className="w-10 h-10 rounded-full bg-primary-container items-center justify-center overflow-hidden">
            <MaterialIcons name="person" size={24} color="#001257" />
          </View>
          <Text className="text-headline-lg font-headline-lg font-bold text-primary tracking-tight hidden md:flex">
            TAXZONE
          </Text>
        </View>
        <TouchableOpacity 
          className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-surface-container-high transition-colors"
          onPress={handleSignOut}
        >
          <MaterialIcons name="logout" size={24} color="#0038d1" />
        </TouchableOpacity>
      </View>

      {/* Main Content */}
      <ScrollView className="flex-1 w-full max-w-7xl mx-auto px-container-margin-mobile md:px-container-margin-desktop py-section-gap">
        <View className="gap-element-gap pb-24">
          
          {/* Header & Search */}
          <View className="flex-col md:flex-row justify-between items-start md:items-center gap-4 mb-4">
            <View>
              <Text className="text-headline-lg-mobile md:text-headline-lg font-headline-lg-mobile md:font-headline-lg text-on-surface">
                My Tasks
              </Text>
              <Text className="text-body-md font-body-md text-text-secondary mt-1">
                Manage your active client engagements
              </Text>
            </View>
            <View className="w-full md:w-96 relative justify-center">
              <View className="absolute left-3 z-10">
                <MaterialIcons name="search" size={20} color="#c4c5d9" />
              </View>
              <TextInput
                className="w-full pl-10 pr-4 py-3 bg-card border border-border rounded-lg shadow-sm text-body-md font-body-md"
                placeholder="Search client or service..."
                placeholderTextColor="#747688"
                value={searchQuery}
                onChangeText={setSearchQuery}
              />
            </View>
          </View>

          {/* Task List Grid */}
          {isLoading ? (
            <View className="h-64 items-center justify-center">
              <ActivityIndicator color="#0038d1" size="large" />
            </View>
          ) : filteredEngagements?.length === 0 ? (
            <EmptyState 
              icon="📭"
              title="All caught up!"
              description={searchQuery ? "No matching engagements found." : "You have no active engagements assigned to you."}
            />
          ) : (
            <View className="flex-row flex-wrap gap-6 justify-start">
              {filteredEngagements?.map((eng) => (
                <TouchableOpacity
                  key={eng.id}
                  style={{ width: isDesktop ? cardWidth : '100%' }}
                  className="bg-card rounded-2xl shadow-sm border border-border p-6 flex-col gap-4 hover:shadow-md transition-all group"
                  activeOpacity={0.8}
                  onPress={() => router.push(`/(consultant)/engagements/${eng.id}` as any)}
                >
                  <View className="flex-row justify-between items-start gap-2">
                    <View className="flex-1">
                      <Text className="text-headline-sm font-headline-sm text-on-surface mb-1" numberOfLines={1}>
                        {(eng.clients as any)?.business_name}
                      </Text>
                      <Text className="text-body-sm font-body-sm text-text-secondary" numberOfLines={1}>
                        {(eng.services as any)?.name} {eng.financial_year ? `FY${eng.financial_year.slice(-2)}` : ''}
                      </Text>
                    </View>
                    <View className={`flex-row items-center gap-1.5 px-3 py-1 rounded-full ${getStatusColor(eng.status)} shrink-0`}>
                      <View className={`w-1.5 h-1.5 rounded-full ${getStatusDotColor(eng.status)}`} />
                      <Text className={`text-label-sm font-label-sm ${getStatusTextColor(eng.status)}`}>
                        {getStatusLabel(eng.status)}
                      </Text>
                    </View>
                  </View>
                  
                  <View className="mt-auto pt-4 border-t border-border flex-row items-center justify-between">
                    <View className="flex-row items-center gap-2">
                      <MaterialIcons name="calendar-today" size={18} color="#747688" />
                      <Text className={`text-body-sm font-body-sm ${eng.due_date && new Date(eng.due_date) < new Date() ? 'text-[#DC2626] font-medium' : 'text-text-secondary'}`}>
                        {formatDueDate(eng.due_date)}
                      </Text>
                    </View>
                    <MaterialIcons name="arrow-forward" size={20} color="#c4c5d9" />
                  </View>
                </TouchableOpacity>
              ))}
            </View>
          )}

        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
