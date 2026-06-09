import { View, Text, FlatList, TouchableOpacity, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import { useQuery } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { EmptyState } from '@/components/ui/EmptyState'

export default function AdminClientsList() {
  const router = useRouter()

  const { data: clients, isLoading, refetch, isRefetching } = useQuery({
    queryKey: ['admin_clients'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clients')
        .select(`
          id,
          business_name,
          business_type,
          pan_number,
          profiles:assigned_consultant_id(full_name)
        `)
        .is('deleted_at', null)
        .order('created_at', { ascending: false })
      
      if (error) throw error
      return data
    }
  })

  return (
    <View className="flex-1 bg-surface">
      <View className="px-6 pt-16 pb-4 bg-white border-b border-border flex-row justify-between items-end">
        <Text className="text-3xl font-bold text-textPrimary">Clients</Text>
        <TouchableOpacity 
          className="bg-primary px-4 py-2 rounded-lg"
          onPress={() => router.push('/(admin)/clients/new')}
          activeOpacity={0.8}
        >
          <Text className="text-white font-semibold">+ New Client</Text>
        </TouchableOpacity>
      </View>

      {isLoading ? (
        <View className="flex-1 items-center justify-center">
          <ActivityIndicator color="#1B4FFF" size="large" />
        </View>
      ) : (
        <FlatList
          data={clients}
          keyExtractor={(item) => item.id}
          contentContainerClassName="p-6 gap-3 pb-32"
          refreshing={isRefetching}
          onRefresh={refetch}
          ListEmptyComponent={
            <EmptyState 
              icon="👥"
              title="No clients yet"
              description="Add your first client to get started with engagements and billing."
            />
          }
          renderItem={({ item }) => (
            <TouchableOpacity 
              className="bg-white p-4 rounded-2xl border border-border"
              activeOpacity={0.7}
            >
              <View className="flex-row justify-between items-start mb-2">
                <Text className="text-lg font-bold text-textPrimary flex-1 mr-4">
                  {item.business_name}
                </Text>
                {item.business_type && (
                  <View className="bg-surface px-2 py-1 rounded-md border border-border">
                    <Text className="text-xs text-textSecondary uppercase font-medium">
                      {item.business_type.replace('_', ' ')}
                    </Text>
                  </View>
                )}
              </View>
              
              <View className="flex-row gap-4">
                {item.pan_number && (
                  <View className="flex-row items-center">
                    <Text className="text-sm text-textSecondary">PAN: </Text>
                    <Text className="text-sm font-medium text-textPrimary">{item.pan_number}</Text>
                  </View>
                )}
                {item.profiles && (
                  <View className="flex-row items-center">
                    <Text className="text-sm text-textSecondary">Consultant: </Text>
                    <Text className="text-sm font-medium text-textPrimary">
                      {(item.profiles as any)?.full_name || 'Unassigned'}
                    </Text>
                  </View>
                )}
              </View>
            </TouchableOpacity>
          )}
        />
      )}
    </View>
  )
}
