import { useState } from 'react'
import { View, Text, TextInput, TouchableOpacity, ScrollView, ActivityIndicator, KeyboardAvoidingView, Platform } from 'react-native'
import { useRouter } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import Toast from 'react-native-toast-message'
import { MaterialIcons } from '@expo/vector-icons'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function NewEngagementScreen() {
  const router = useRouter()
  const queryClient = useQueryClient()
  const { firmId } = useAuthStore()

  const [form, setForm] = useState({
    client_id: '',
    service_id: '',
    consultant_id: '',
    financial_year: '2023-24',
    period: 'Q1', // Preserved for backend compatibility
    due_date: new Date().toISOString().split('T')[0]
  })

  const [clientSearch, setClientSearch] = useState('')

  // Fetch Clients
  const { data: clients, isLoading: clientsLoading } = useQuery({
    queryKey: ['admin_clients_dropdown'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('clients')
        .select('id, business_name, assigned_consultant_id')
        .is('deleted_at', null)
        .order('business_name')
      if (error) throw error
      return data
    }
  })

  // Fetch Services
  const { data: services, isLoading: servicesLoading } = useQuery({
    queryKey: ['services_dropdown'],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('services')
        .select('id, name')
        .order('name')
      if (error) throw error
      return data
    }
  })

  // Fetch Consultants
  const { data: consultants, isLoading: consultantsLoading } = useQuery({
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

  const createEngagement = useMutation({
    mutationFn: async () => {
      const { data, error } = await supabase.rpc('create_engagement_with_templates', {
        p_client_id: form.client_id,
        p_service_id: form.service_id,
        p_consultant_id: form.consultant_id,
        p_financial_year: form.financial_year,
        p_period: form.period,
        p_due_date: form.due_date
      })
      
      if (error) throw error
      return data
    },
    onSuccess: () => {
      Toast.show({ type: 'success', text1: 'Engagement Created!' })
      queryClient.invalidateQueries({ queryKey: ['admin_dashboard_stats'] })
      router.back()
    },
    onError: (err: any) => {
      Toast.show({ type: 'error', text1: 'Creation failed', text2: err.message })
    }
  })

  const handleSubmit = () => {
    if (!form.client_id || !form.service_id) {
      Toast.show({ type: 'error', text1: 'Client and Service are required' })
      return
    }
    createEngagement.mutate()
  }

  const handleClientSelect = (clientId: string) => {
    const client = clients?.find(c => c.id === clientId)
    setForm(prev => ({
      ...prev,
      client_id: clientId,
      consultant_id: prev.consultant_id || (client?.assigned_consultant_id ?? '')
    }))
  }

  const filteredClients = clients?.filter(c => c.business_name.toLowerCase().includes(clientSearch.toLowerCase()))

  const getInitials = (name: string) => {
    return name.split(' ').map(n => n[0]).join('').substring(0, 2).toUpperCase()
  }

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {/* Top App Bar */}
      <View className="flex-row justify-between items-center w-full px-container-margin-mobile md:px-container-margin-desktop py-4 shadow-sm bg-surface z-40 border-b border-border">
        <View className="flex-row items-center gap-4">
          <TouchableOpacity onPress={() => router.back()} className="p-2 -ml-2 rounded-full hover:bg-surface-container-high transition-colors">
            <MaterialIcons name="arrow-back" size={24} color="#434656" />
          </TouchableOpacity>
        </View>
        <Text className="text-headline-lg-mobile md:text-headline-lg font-headline-lg-mobile md:font-headline-lg font-bold text-primary tracking-tight">
          TAXZONE
        </Text>
        <TouchableOpacity className="p-2 -mr-2 rounded-full hover:bg-surface-container-high transition-colors">
          <MaterialIcons name="notifications" size={24} color="#0038d1" />
        </TouchableOpacity>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView className="flex-1 w-full max-w-3xl mx-auto px-container-margin-mobile md:px-container-margin-desktop py-8" contentContainerStyle={{ paddingBottom: 150 }}>
          
          <View className="mb-8">
            <Text className="text-headline-xl font-headline-xl text-on-surface">Create New Engagement</Text>
            <Text className="text-body-md font-body-md text-text-secondary mt-2">Configure client details and assign scope parameters.</Text>
          </View>

          <View className="space-y-6 gap-6">
            
            {/* Client Details Card */}
            <View className="bg-card rounded-2xl shadow-sm border border-border p-6">
              <View className="flex-row items-center gap-2 mb-6">
                <MaterialIcons name="business" size={24} color="#0038d1" />
                <Text className="text-headline-sm font-headline-sm text-on-surface">Client Details</Text>
              </View>

              <View className="space-y-3 gap-3">
                <Text className="text-label-md font-label-md text-on-surface block">Select Client</Text>
                
                <View className="relative justify-center">
                  <View className="absolute left-3 z-10">
                    <MaterialIcons name="search" size={20} color="#c4c5d9" />
                  </View>
                  <TextInput
                    className="w-full pl-10 pr-4 py-3 rounded-lg border border-border bg-surface text-body-md font-body-md"
                    placeholder="Search clients..."
                    placeholderTextColor="#747688"
                    value={clientSearch}
                    onChangeText={setClientSearch}
                  />
                </View>

                {clientsLoading ? (
                  <ActivityIndicator color="#0038d1" />
                ) : (
                  <ScrollView style={{ maxHeight: 150 }} nestedScrollEnabled className="mt-2 border border-border rounded-lg bg-surface">
                    {filteredClients?.map((c) => (
                      <TouchableOpacity
                        key={c.id}
                        className={`p-3 border-b border-border last:border-b-0 ${form.client_id === c.id ? 'bg-primary-fixed' : 'hover:bg-surface-container-high'}`}
                        onPress={() => handleClientSelect(c.id)}
                      >
                        <Text className={`font-medium ${form.client_id === c.id ? 'text-primary' : 'text-on-surface'}`}>
                          {c.business_name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                    {filteredClients?.length === 0 && (
                      <View className="p-4 items-center">
                        <Text className="text-text-secondary font-body-md">No clients found.</Text>
                      </View>
                    )}
                  </ScrollView>
                )}
              </View>
            </View>

            {/* Engagement Scope Card */}
            <View className="bg-card rounded-2xl shadow-sm border border-border p-6">
              <View className="flex-row items-center gap-2 mb-6">
                <MaterialIcons name="assignment" size={24} color="#0038d1" />
                <Text className="text-headline-sm font-headline-sm text-on-surface">Engagement Scope</Text>
              </View>

              <View className="space-y-6 gap-6">
                {/* Service Type */}
                <View className="space-y-3 gap-3">
                  <Text className="text-label-md font-label-md text-on-surface block">Service Type</Text>
                  {servicesLoading ? (
                    <ActivityIndicator color="#0038d1" />
                  ) : (
                    <View className="flex-row flex-wrap gap-3">
                      {services?.map((s) => (
                        <TouchableOpacity
                          key={s.id}
                          className={`px-5 py-2.5 rounded-lg border-2 ${
                            form.service_id === s.id 
                            ? 'bg-primary-container border-primary' 
                            : 'bg-surface border-border hover:bg-surface-container-high'
                          }`}
                          onPress={() => setForm({ ...form, service_id: s.id })}
                        >
                          <Text className={`font-label-md text-label-md ${
                            form.service_id === s.id ? 'text-on-primary-fixed-variant' : 'text-on-surface-variant'
                          }`}>
                            {s.name}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </View>
                  )}
                </View>

                {/* Financial Year & Period */}
                <View className="flex-row gap-4">
                  <View className="space-y-3 gap-3 flex-1">
                    <Text className="text-label-md font-label-md text-on-surface block">Financial Year</Text>
                    <View className="relative justify-center">
                      <TextInput
                        className="w-full pl-4 pr-10 py-3 rounded-lg border border-border bg-surface text-body-md font-body-md"
                        value={form.financial_year}
                        onChangeText={(t) => setForm({ ...form, financial_year: t })}
                      />
                    </View>
                  </View>
                  
                  <View className="space-y-3 gap-3 flex-1">
                    <Text className="text-label-md font-label-md text-on-surface block">Period</Text>
                    <View className="relative justify-center">
                      <TextInput
                        className="w-full pl-4 pr-10 py-3 rounded-lg border border-border bg-surface text-body-md font-body-md"
                        value={form.period}
                        onChangeText={(t) => setForm({ ...form, period: t })}
                      />
                    </View>
                  </View>
                </View>
              </View>
            </View>

            {/* Assignments & Timeline Card */}
            <View className="bg-card rounded-2xl shadow-sm border border-border p-6">
              <View className="flex-row items-center gap-2 mb-6">
                <MaterialIcons name="group" size={24} color="#0038d1" />
                <Text className="text-headline-sm font-headline-sm text-on-surface">Assignments & Timeline</Text>
              </View>

              <View className="space-y-6 gap-6">
                {/* Assign Consultant */}
                <View className="space-y-3 gap-3">
                  <View className="flex-row justify-between items-center">
                    <Text className="text-label-md font-label-md text-on-surface block">Assign Consultant</Text>
                  </View>

                  {consultantsLoading ? (
                    <ActivityIndicator color="#0038d1" />
                  ) : (
                    <ScrollView horizontal showsHorizontalScrollIndicator={false} className="flex-row gap-2 pb-2 -mx-2 px-2" contentContainerStyle={{ gap: 8 }}>
                      {/* Unassigned Option */}
                      <TouchableOpacity
                        className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 min-w-[90px] ${
                          !form.consultant_id ? 'bg-surface-container-low border-primary' : 'hover:bg-surface border-transparent hover:border-border'
                        }`}
                        onPress={() => setForm({ ...form, consultant_id: '' })}
                      >
                        <View className="w-12 h-12 rounded-full bg-surface-container-highest flex items-center justify-center">
                          <MaterialIcons name="person-off" size={24} color="#434656" />
                        </View>
                        <Text className="text-label-sm font-label-sm text-on-surface-variant text-center mt-2">Unassigned</Text>
                      </TouchableOpacity>

                      {/* Consultants */}
                      {consultants?.map((c) => (
                        <TouchableOpacity
                          key={c.id}
                          className={`flex flex-col items-center gap-2 p-3 rounded-xl border-2 min-w-[90px] ${
                            form.consultant_id === c.id ? 'bg-surface-container-low border-primary' : 'hover:bg-surface border-transparent hover:border-border'
                          }`}
                          onPress={() => setForm({ ...form, consultant_id: c.id })}
                        >
                          <View className="w-12 h-12 rounded-full bg-primary-container flex items-center justify-center">
                            <Text className="text-on-primary-fixed font-headline-sm font-bold">{getInitials(c.full_name || 'U')}</Text>
                          </View>
                          <Text className={`text-label-sm font-label-sm text-center mt-2 ${form.consultant_id === c.id ? 'text-on-surface' : 'text-on-surface-variant'}`}>
                            {c.full_name?.split(' ')[0]}
                          </Text>
                        </TouchableOpacity>
                      ))}
                    </ScrollView>
                  )}
                </View>

                {/* Due Date */}
                <View className="space-y-3 pt-4 border-t border-border gap-3">
                  <Text className="text-label-md font-label-md text-on-surface block">Due Date (YYYY-MM-DD)</Text>
                  <View className="relative justify-center w-full md:w-1/2">
                    <TextInput
                      className="w-full pl-4 pr-10 py-3 rounded-lg border border-border bg-surface text-body-md font-body-md text-on-surface"
                      value={form.due_date}
                      onChangeText={(t) => setForm({ ...form, due_date: t })}
                    />
                    <View className="absolute right-3 pointer-events-none">
                      <MaterialIcons name="calendar-today" size={20} color="#747688" />
                    </View>
                  </View>
                </View>

              </View>
            </View>

          </View>
        </ScrollView>
      </KeyboardAvoidingView>

      {/* Fixed Footer Action */}
      <View className="absolute bottom-0 left-0 w-full bg-card border-t border-border p-4 md:p-6 z-50 flex-row justify-center pb-safe">
        <View className="w-full max-w-3xl flex-row gap-4">
          <TouchableOpacity 
            className="flex-[2] bg-primary py-4 rounded-xl shadow-md hover:bg-primary-fixed-variant transition-colors flex-row justify-center items-center gap-2"
            onPress={handleSubmit}
            disabled={createEngagement.isPending}
            activeOpacity={0.8}
          >
            {createEngagement.isPending ? (
              <ActivityIndicator color="white" />
            ) : (
              <>
                <Text className="text-on-primary font-headline-sm text-headline-sm">Save & Generate Document Requests</Text>
                <MaterialIcons name="arrow-forward" size={20} color="#ffffff" />
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </SafeAreaView>
  )
}
