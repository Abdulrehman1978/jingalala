import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator } from 'react-native'
import { useRouter } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import Toast from 'react-native-toast-message'
import { EmptyState } from '@/components/ui/EmptyState'

export default function NewClientScreen() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { firmId } = useAuthStore()

  const [form, setForm] = useState({
    business_name: '',
    pan_number: '',
    gstin: '',
    business_type: 'individual',
    assigned_consultant_id: ''
  })

  const { data: consultants } = useQuery({
    queryKey: ['consultants', firmId],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('profiles')
        .select('id, full_name')
        .eq('firm_id', firmId!)
        .in('role', ['consultant', 'admin'])
      if (error) throw error
      return data
    },
    enabled: !!firmId
  })

  const createClient = useMutation({
    mutationFn: async () => {
      if (!firmId) throw new Error('No firm ID found')
      const { data, error } = await supabase
        .from('clients')
        .insert({
          firm_id: firmId,
          business_name: form.business_name.trim(),
          pan_number: form.pan_number.trim().toUpperCase() || null,
          gstin: form.gstin.trim().toUpperCase() || null,
          business_type: form.business_type,
          assigned_consultant_id: form.assigned_consultant_id || null
        })
        .select()
        .single()
      
      if (error) throw error
      return data
    },
    onSuccess: () => {
      Toast.show({ type: 'success', text1: 'Client Created Successfully' })
      queryClient.invalidateQueries({ queryKey: ['admin_clients'] })
      router.back()
    },
    onError: (err: any) => {
      Toast.show({ type: 'error', text1: 'Failed to create client', text2: err.message })
    }
  })

  const handleSubmit = () => {
    if (!form.business_name.trim()) {
      Toast.show({ type: 'error', text1: 'Business Name is required' })
      return
    }
    createClient.mutate()
  }

  return (
    <ScrollView className="flex-1 bg-surface">
      <View className="px-6 pt-16 pb-4 bg-white border-b border-border flex-row justify-between items-center">
        <TouchableOpacity onPress={() => router.back()} className="w-10 h-10 justify-center">
          <Text className="text-2xl text-primary">←</Text>
        </TouchableOpacity>
        <Text className="text-xl font-bold text-textPrimary">New Client</Text>
        <View className="w-10" />
      </View>

      {!firmId ? (
        <View className="flex-1 p-6 justify-center">
          <EmptyState 
            icon="🏢"
            title="Firm Profile Required"
            description="Your account is not linked to an accounting firm yet. Please contact support or your administrator to set up your firm profile before creating clients."
          />
        </View>
      ) : (
        <View className="p-6 gap-6 pb-32">
          <View>
          <Text className="text-sm font-semibold text-textPrimary mb-2">Business Name *</Text>
          <TextInput
            className="border border-border rounded-xl px-4 py-3 bg-white text-base text-textPrimary"
            placeholder="e.g. Amit Sharma Enterprises"
            value={form.business_name}
            onChangeText={(t) => setForm({ ...form, business_name: t })}
          />
        </View>

        <View>
          <Text className="text-sm font-semibold text-textPrimary mb-2">Business Type</Text>
          <View className="flex-row flex-wrap gap-2">
            {['individual', 'proprietorship', 'pvt_ltd', 'llp'].map((type) => (
              <TouchableOpacity
                key={type}
                className={`px-4 py-2 rounded-lg border ${form.business_type === type ? 'bg-primary border-primary' : 'bg-white border-border'}`}
                onPress={() => setForm({ ...form, business_type: type })}
              >
                <Text className={`font-medium ${form.business_type === type ? 'text-white' : 'text-textSecondary'}`}>
                  {type.replace('_', ' ').toUpperCase()}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <View>
          <Text className="text-sm font-semibold text-textPrimary mb-2">PAN Number</Text>
          <TextInput
            className="border border-border rounded-xl px-4 py-3 bg-white text-base text-textPrimary"
            placeholder="ABCDE1234F"
            autoCapitalize="characters"
            maxLength={10}
            value={form.pan_number}
            onChangeText={(t) => setForm({ ...form, pan_number: t })}
          />
        </View>

        <View>
          <Text className="text-sm font-semibold text-textPrimary mb-2">GSTIN (Optional)</Text>
          <TextInput
            className="border border-border rounded-xl px-4 py-3 bg-white text-base text-textPrimary"
            placeholder="22AAAAA0000A1Z5"
            autoCapitalize="characters"
            maxLength={15}
            value={form.gstin}
            onChangeText={(t) => setForm({ ...form, gstin: t })}
          />
        </View>

        <View>
          <Text className="text-sm font-semibold text-textPrimary mb-2">Assign Consultant</Text>
          <View className="flex-row flex-wrap gap-2">
             <TouchableOpacity
                className={`px-4 py-2 rounded-lg border ${!form.assigned_consultant_id ? 'bg-primary border-primary' : 'bg-white border-border'}`}
                onPress={() => setForm({ ...form, assigned_consultant_id: '' })}
              >
                <Text className={`font-medium ${!form.assigned_consultant_id ? 'text-white' : 'text-textSecondary'}`}>
                  Unassigned
                </Text>
              </TouchableOpacity>
            {consultants?.map((c) => (
              <TouchableOpacity
                key={c.id}
                className={`px-4 py-2 rounded-lg border ${form.assigned_consultant_id === c.id ? 'bg-primary border-primary' : 'bg-white border-border'}`}
                onPress={() => setForm({ ...form, assigned_consultant_id: c.id })}
              >
                <Text className={`font-medium ${form.assigned_consultant_id === c.id ? 'text-white' : 'text-textSecondary'}`}>
                  {c.full_name}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </View>

        <TouchableOpacity
          className="bg-primary py-4 rounded-xl items-center mt-4"
          onPress={handleSubmit}
          disabled={createClient.isPending}
        >
          {createClient.isPending ? (
            <ActivityIndicator color="white" />
          ) : (
            <Text className="text-white font-bold text-lg">Create Client</Text>
          )}
        </TouchableOpacity>
        </View>
      )}
    </ScrollView>
  )
}
