import { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Linking, TextInput, KeyboardAvoidingView, Platform } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { supabase } from '@/lib/supabase'
import Toast from 'react-native-toast-message'
import { MaterialIcons } from '@expo/vector-icons'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function EngagementDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const queryClient = useQueryClient()
  const [rejectingDocId, setRejectingDocId] = useState<string | null>(null)
  const [rejectionReason, setRejectionReason] = useState('')

  // Fetch Engagement Details
  const { data: engagement, isLoading: isEngLoading } = useQuery({
    queryKey: ['engagement', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('engagements')
        .select(`
          id, status, financial_year, period, due_date,
          services (name),
          clients (business_name, pan_number, gstin)
        `)
        .eq('id', id)
        .single()
      if (error) throw error
      return data
    }
  })

  // Fetch Document Requests with their latest uploaded Document
  const { data: documentRequests, isLoading: isDocsLoading } = useQuery({
    queryKey: ['document_requests', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('document_requests')
        .select(`
          *,
          documents(*)
        `)
        .eq('engagement_id', id)
        .order('created_at', { ascending: true })
      
      if (error) throw error
      return data
    }
  })

  // Update Document Status
  const updateDocStatus = useMutation({
    mutationFn: async ({ documentId, status, reason }: { documentId: string, status: 'approved' | 'rejected', reason?: string }) => {
      const { error } = await supabase
        .from('documents')
        .update({ status, rejection_reason: reason || null })
        .eq('id', documentId)
      if (error) throw error
    },
    onSuccess: () => {
      Toast.show({ type: 'success', text1: 'Document updated successfully' })
      queryClient.invalidateQueries({ queryKey: ['document_requests', id] })
      setRejectingDocId(null)
      setRejectionReason('')
    },
    onError: (err: any) => {
      Toast.show({ type: 'error', text1: 'Failed to update document', text2: err.message })
    }
  })

  const getEngagementStatusInfo = (status: string) => {
    switch (status) {
      case 'pending_documents': return { color: 'bg-[#F59E0B]/10 text-[#F59E0B]', icon: 'hourglass-empty' as const }
      case 'in_progress': return { color: 'bg-[#0038d1]/10 text-[#0038d1]', icon: 'sync' as const }
      case 'completed': return { color: 'bg-[#16A34A]/10 text-[#16A34A]', icon: 'check-circle' as const }
      case 'cancelled': return { color: 'bg-[#DC2626]/10 text-[#DC2626]', icon: 'cancel' as const }
      default: return { color: 'bg-[#e2e7ff] text-[#434656]', icon: 'info' as const }
    }
  }

  const formatDueDate = (dateString: string | null) => {
    if (!dateString) return 'No due date'
    const date = new Date(dateString)
    return `Due: ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
  }

  const handleDownload = async (path: string | null) => {
    if (!path) return
    const { data } = supabase.storage.from('documents').getPublicUrl(path)
    if (data.publicUrl) {
      Linking.openURL(data.publicUrl)
    }
  }

  if (isEngLoading) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <ActivityIndicator color="#0038d1" size="large" />
      </View>
    )
  }

  if (!engagement) {
    return (
      <View className="flex-1 items-center justify-center bg-surface">
        <Text className="text-on-surface">Engagement not found</Text>
      </View>
    )
  }

  const engStatus = getEngagementStatusInfo(engagement.status)

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {/* Top Navigation AppBar */}
      <View className="flex-row justify-between items-center w-full px-container-margin-mobile md:px-container-margin-desktop py-4 shadow-sm bg-surface z-50 border-b border-border">
        <View className="flex-row items-center gap-4">
          <TouchableOpacity 
            className="p-2 hover:bg-surface-variant rounded-full transition-colors text-on-surface flex items-center justify-center"
            onPress={() => router.back()}
          >
            <MaterialIcons name="arrow-back" size={24} color="#131b2e" />
          </TouchableOpacity>
          <Text className="text-headline-md font-headline-md font-bold text-primary tracking-tight">
            TAXZONE
          </Text>
        </View>
        <View className="flex-row items-center gap-4">
          <TouchableOpacity className="p-2 text-on-surface-variant hover:text-primary transition-colors duration-200 rounded-full flex items-center justify-center">
            <MaterialIcons name="notifications" size={24} color="#434656" />
          </TouchableOpacity>
          <View className="w-10 h-10 rounded-full bg-primary-container text-on-primary-container flex items-center justify-center overflow-hidden">
            <MaterialIcons name="person" size={24} color="#001257" />
          </View>
        </View>
      </View>

      <KeyboardAvoidingView 
        behavior={Platform.OS === "ios" ? "padding" : "height"}
        className="flex-1"
      >
        <ScrollView className="flex-1 w-full max-w-4xl mx-auto px-container-margin-mobile md:px-container-margin-desktop py-8" contentContainerStyle={{ paddingBottom: 150 }}>
          
          {/* Header Section */}
          <View className="mb-8 md:mb-12">
            <View className="flex-col md:flex-row md:items-end justify-between gap-4">
              <View>
                <Text className="text-headline-lg-mobile md:text-headline-lg font-headline-lg-mobile md:font-headline-lg text-on-surface mb-2">
                  {(engagement.clients as any)?.business_name}
                </Text>
                <View className="flex-row flex-wrap items-center gap-3 text-body-md font-body-md text-text-secondary">
                  <View className="flex-row items-center gap-1">
                    <MaterialIcons name="description" size={16} color="#64748B" />
                    <Text className="text-text-secondary">{(engagement.services as any)?.name}</Text>
                  </View>
                  <View className="w-1 h-1 rounded-full bg-outline-variant" />
                  <View className="flex-row items-center gap-1">
                    <MaterialIcons name="calendar-today" size={16} color="#F59E0B" />
                    <Text className="text-[#F59E0B] font-medium">{formatDueDate(engagement.due_date)}</Text>
                  </View>
                  {engagement.financial_year && (
                    <>
                      <View className="w-1 h-1 rounded-full bg-outline-variant" />
                      <Text className="text-text-secondary">FY: {engagement.financial_year}</Text>
                    </>
                  )}
                </View>
              </View>
              
              <View className={`inline-flex flex-row items-center gap-2 px-4 py-2 rounded-full ${engStatus.color}`}>
                <MaterialIcons name={engStatus.icon} size={18} color="inherit" />
                <Text className="font-label-md text-label-md uppercase tracking-wider" style={{ color: 'inherit' }}>
                  {engagement.status.replace('_', ' ')}
                </Text>
              </View>
            </View>
          </View>

          <Text className="text-headline-sm font-headline-sm text-on-surface mb-6 border-b border-border pb-2">
            Documents for Review
          </Text>

          {/* Document List */}
          {isDocsLoading ? (
            <ActivityIndicator color="#0038d1" />
          ) : documentRequests?.length === 0 ? (
            <View className="bg-card shadow-sm rounded-2xl border border-border p-8 items-center">
              <Text className="text-text-secondary">No documents requested for this engagement.</Text>
            </View>
          ) : (
            <View className="gap-6">
              {documentRequests?.map((req) => {
                const latestDoc = req.documents?.sort((a: any, b: any) => 
                  new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
                )[0]
                
                const displayStatus = !latestDoc ? 'awaiting_upload' 
                                    : latestDoc.status === 'pending' ? 'pending_review' 
                                    : latestDoc.status
                
                const isRejected = displayStatus === 'rejected'
                const isApproved = displayStatus === 'approved'
                const isPending = displayStatus === 'pending_review'

                return (
                  <View 
                    key={req.id} 
                    className={`bg-card shadow-sm rounded-2xl border ${isRejected ? 'border-[#DC2626]/30' : 'border-border'} p-6 relative overflow-hidden transition-all hover:shadow-md group`}
                  >
                    {isRejected && <View className="absolute left-0 top-0 bottom-0 w-1 bg-[#DC2626]" />}
                    
                    <View className="flex-col gap-6">
                      {/* Top Info Row */}
                      <View className="flex-col md:flex-row md:items-center justify-between gap-6">
                        <View className="flex-row items-start gap-4 flex-1">
                          <View className="p-3 bg-surface-variant rounded-xl text-primary flex-shrink-0">
                            <MaterialIcons name="insert-drive-file" size={24} color="#0038d1" />
                          </View>
                          <View className="flex-1">
                            <Text className="text-body-lg font-body-lg font-medium text-on-surface mb-1">
                              {req.title} {req.is_required && <Text className="text-[#DC2626]">*</Text>}
                            </Text>
                            {req.description && (
                              <Text className="text-body-sm font-body-sm text-text-secondary mb-2">{req.description}</Text>
                            )}
                            <View className="flex-row flex-wrap items-center gap-2">
                              {displayStatus === 'awaiting_upload' ? (
                                <View className="bg-[#F59E0B]/10 px-2 py-0.5 rounded-full">
                                  <Text className="text-[#F59E0B] text-label-sm font-label-sm uppercase tracking-wider">Awaiting Upload</Text>
                                </View>
                              ) : isPending ? (
                                <View className="bg-[#16A34A]/10 px-2 py-0.5 rounded-full">
                                  <Text className="text-[#16A34A] text-label-sm font-label-sm uppercase tracking-wider">Uploaded</Text>
                                </View>
                              ) : isApproved ? (
                                <View className="bg-[#16A34A] px-2 py-0.5 rounded-full">
                                  <Text className="text-white text-label-sm font-label-sm uppercase tracking-wider">Approved</Text>
                                </View>
                              ) : isRejected ? (
                                <View className="bg-[#DC2626]/10 px-2 py-0.5 rounded-full">
                                  <Text className="text-[#DC2626] text-label-sm font-label-sm uppercase tracking-wider">Rejected</Text>
                                </View>
                              ) : null}
                              
                              {latestDoc && (
                                <Text className="text-body-sm font-body-sm text-text-secondary">
                                  Last modified: {new Date(latestDoc.updated_at || latestDoc.created_at || Date.now()).toLocaleDateString()}
                                </Text>
                              )}
                            </View>
                          </View>
                        </View>

                        {/* Actions */}
                        {latestDoc && !rejectingDocId && !isApproved && !isRejected && (
                          <View className="flex-row items-center flex-wrap gap-3 w-full md:w-auto">
                            <TouchableOpacity 
                              className="flex-1 md:flex-none py-2 px-4 flex-row items-center justify-center gap-2"
                              onPress={() => handleDownload(latestDoc.storage_path)}
                            >
                              <MaterialIcons name="visibility" size={16} color="#0038d1" />
                              <Text className="text-primary font-label-md text-label-md">View File</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                              className="flex-1 md:flex-none bg-[#DC2626]/10 py-2 px-4 rounded-lg flex-row items-center justify-center gap-2 border border-transparent hover:border-[#DC2626]"
                              onPress={() => setRejectingDocId(latestDoc.id)}
                            >
                              <MaterialIcons name="close" size={16} color="#DC2626" />
                              <Text className="text-[#DC2626] font-label-md text-label-md">Reject</Text>
                            </TouchableOpacity>
                            <TouchableOpacity 
                              className="flex-1 md:flex-none bg-[#16A34A] py-2 px-6 rounded-lg flex-row items-center justify-center gap-2 shadow-sm"
                              onPress={() => updateDocStatus.mutate({ documentId: latestDoc.id, status: 'approved' })}
                              disabled={updateDocStatus.isPending}
                            >
                              <MaterialIcons name="check" size={16} color="#ffffff" />
                              <Text className="text-white font-label-md text-label-md">Approve</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                        
                        {(isApproved || isRejected) && latestDoc && (
                          <View className="flex-row items-center gap-3 w-full md:w-auto opacity-70">
                            <TouchableOpacity 
                              className="py-2 px-4 flex-row items-center justify-center gap-2"
                              onPress={() => handleDownload(latestDoc.storage_path)}
                            >
                              <MaterialIcons name="visibility" size={16} color="#0038d1" />
                              <Text className="text-primary font-label-md text-label-md">View File</Text>
                            </TouchableOpacity>
                          </View>
                        )}
                      </View>

                      {/* Display Rejection Reason if already rejected */}
                      {isRejected && latestDoc?.rejection_reason && (
                        <View className="bg-[#DC2626]/5 rounded-xl p-4 border border-[#DC2626]/20 mt-2">
                          <Text className="text-[#DC2626] text-label-sm font-label-sm uppercase mb-1">Rejection Reason</Text>
                          <Text className="text-text-secondary text-body-sm font-body-sm">{latestDoc.rejection_reason}</Text>
                        </View>
                      )}

                      {/* Rejection Input Area */}
                      {latestDoc && rejectingDocId === latestDoc.id && (
                        <View className="bg-surface-container-low rounded-xl p-4 border border-border mt-2">
                          <View className="flex-row items-center gap-2 mb-2">
                            <MaterialIcons name="error" size={16} color="#DC2626" />
                            <Text className="text-label-md font-label-md text-on-surface">Provide Rejection Reason</Text>
                          </View>
                          <View className="flex-col gap-3">
                            <TextInput 
                              className="w-full rounded-lg border border-border bg-surface-container-lowest text-on-surface text-body-md font-body-md p-3 min-h-[80px]"
                              placeholder="Explain what is missing or incorrect..."
                              placeholderTextColor="#747688"
                              multiline
                              textAlignVertical="top"
                              value={rejectionReason}
                              onChangeText={setRejectionReason}
                            />
                            <View className="flex-row justify-end gap-3 mt-1">
                              <TouchableOpacity 
                                className="py-2 px-4 rounded-lg items-center justify-center"
                                onPress={() => { setRejectingDocId(null); setRejectionReason('') }}
                              >
                                <Text className="text-text-secondary font-label-md text-label-md">Cancel</Text>
                              </TouchableOpacity>
                              <TouchableOpacity 
                                className="bg-primary py-2 px-6 rounded-lg flex-row items-center justify-center gap-2 shadow-sm"
                                onPress={() => {
                                  if (!rejectionReason.trim()) {
                                    Toast.show({ type: 'error', text1: 'Reason required' })
                                    return
                                  }
                                  updateDocStatus.mutate({ documentId: latestDoc.id, status: 'rejected', reason: rejectionReason })
                                }}
                                disabled={updateDocStatus.isPending}
                              >
                                {updateDocStatus.isPending ? (
                                  <ActivityIndicator color="white" size="small" />
                                ) : (
                                  <>
                                    <MaterialIcons name="send" size={16} color="#ffffff" />
                                    <Text className="text-white font-label-md text-label-md">Send to Client</Text>
                                  </>
                                )}
                              </TouchableOpacity>
                            </View>
                          </View>
                        </View>
                      )}

                    </View>
                  </View>
                )
              })}
            </View>
          )}

        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  )
}
