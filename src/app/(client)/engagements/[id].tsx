import { useState } from 'react'
import { View, Text, ScrollView, TouchableOpacity, ActivityIndicator, Linking } from 'react-native'
import { useLocalSearchParams, useRouter } from 'expo-router'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import * as DocumentPicker from 'expo-document-picker'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import Toast from 'react-native-toast-message'
import { MaterialIcons } from '@expo/vector-icons'
import { SafeAreaView } from 'react-native-safe-area-context'

export default function ClientEngagementDetailScreen() {
  const { id } = useLocalSearchParams<{ id: string }>()
  const router = useRouter()
  const queryClient = useQueryClient()
  const { session } = useAuthStore()
  const [uploadingDocId, setUploadingDocId] = useState<string | null>(null)

  // Fetch Engagement Details
  const { data: engagement, isLoading: isEngLoading } = useQuery({
    queryKey: ['client_engagement', id],
    queryFn: async () => {
      const { data, error } = await supabase
        .from('engagements')
        .select(`
          id, status, financial_year, period, due_date,
          services (name)
        `)
        .eq('id', id)
        .single()
      if (error) throw error
      return data
    }
  })

  // Fetch Document Requests + documents
  const { data: documentRequests, isLoading: isDocsLoading } = useQuery({
    queryKey: ['client_document_requests', id],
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

  const uploadFile = useMutation({
    mutationFn: async ({ reqId, fileUri, fileName }: { reqId: string, fileUri: string, fileName: string }) => {
      const storagePath = `engagements/${id}/${Date.now()}_${fileName.replace(/[^a-zA-Z0-9.-]/g, '_')}`
      
      const response = await fetch(fileUri)
      const blob = await response.blob()

      const { error: uploadError } = await supabase.storage
        .from('documents')
        .upload(storagePath, blob, { upsert: true })

      if (uploadError) throw uploadError

      const { error: insertError } = await supabase
        .from('documents')
        .insert({
          engagement_id: id,
          document_request_id: reqId,
          uploaded_by: session!.user.id,
          file_name: fileName,
          storage_path: storagePath,
          file_type: blob.type || 'application/octet-stream',
          file_size_kb: Math.round(blob.size / 1024),
          status: 'pending' // pending review
        })

      if (insertError) throw insertError
      
      // Update overall engagement status if needed
      if (engagement?.status === 'pending') {
        await supabase.from('engagements').update({ status: 'in_progress' }).eq('id', id)
      }
    },
    onSuccess: () => {
      Toast.show({ type: 'success', text1: 'Document uploaded successfully' })
      queryClient.invalidateQueries({ queryKey: ['client_document_requests', id] })
      queryClient.invalidateQueries({ queryKey: ['client_engagement', id] })
    },
    onError: (err: any) => {
      Toast.show({ type: 'error', text1: 'Upload failed', text2: err.message })
    },
    onSettled: () => {
      setUploadingDocId(null)
    }
  })

  const handlePickDocument = async (reqId: string) => {
    try {
      const result = await DocumentPicker.getDocumentAsync({
        type: '*/*',
        copyToCacheDirectory: true
      })

      if (result.canceled) return

      const file = result.assets[0]
      setUploadingDocId(reqId)
      uploadFile.mutate({ reqId, fileUri: file.uri, fileName: file.name })
    } catch (err) {
      console.error(err)
      Toast.show({ type: 'error', text1: 'Failed to pick document' })
    }
  }

  const handleDownload = async (path: string | null) => {
    if (!path) return
    const { data } = supabase.storage.from('documents').getPublicUrl(path)
    if (data.publicUrl) {
      Linking.openURL(data.publicUrl)
    }
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'pending': return 'bg-primary-container/10 text-primary'
      case 'in_progress': return 'bg-[#0038d1]/10 text-[#0038d1]'
      case 'completed': return 'bg-[#16A34A]/10 text-[#16A34A]'
      case 'cancelled': return 'bg-[#DC2626]/10 text-[#DC2626]'
      default: return 'bg-primary-container/10 text-primary'
    }
  }

  const formatDueDate = (dateString: string | null) => {
    if (!dateString) return 'No due date'
    const date = new Date(dateString)
    return `Due: ${date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}`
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

  // Check if any documents are missing
  const missingCount = documentRequests?.filter(req => {
    const latestDoc = req.documents?.sort((a: any, b: any) => 
      new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
    )[0]
    return !latestDoc || latestDoc.status === 'rejected'
  }).length || 0

  return (
    <SafeAreaView className="flex-1 bg-surface" edges={['top']}>
      {/* Top App Bar */}
      <View className="flex-row items-center w-full px-container-margin-mobile md:px-container-margin-desktop py-4 shadow-sm bg-surface z-50 border-b border-border">
        <TouchableOpacity 
          className="p-2 -ml-2 mr-2 hover:bg-surface-variant rounded-full transition-colors text-on-surface"
          onPress={() => router.back()}
        >
          <MaterialIcons name="arrow-back" size={24} color="#131b2e" />
        </TouchableOpacity>
        <Text className="text-headline-md font-headline-md font-bold text-primary tracking-tight">
          TAXZONE
        </Text>
      </View>

      <ScrollView className="flex-1 w-full max-w-5xl mx-auto px-container-margin-mobile md:px-container-margin-desktop py-8 md:py-12">
        <View className="flex-col gap-section-gap pb-32">
          
          {/* Page Header */}
          <View className="flex-row justify-between items-end">
            <View>
              <Text className="text-headline-lg-mobile md:text-headline-xl font-headline-lg-mobile md:font-headline-xl text-on-surface">
                Service Details
              </Text>
              <Text className="text-body-lg font-body-lg text-text-secondary mt-2">
                Upload requested documents and view status.
              </Text>
            </View>
          </View>

          {/* Active Service Card */}
          <View className="bg-card shadow-sm rounded-2xl border border-border p-6 md:p-8 flex-col gap-6 relative overflow-hidden group">
            <View className="flex-row justify-between items-start z-10 relative">
              <View>
                <View className="flex-row flex-wrap items-center gap-3 mb-2">
                  <View className={`px-3 py-1 rounded-full ${getStatusColor(engagement.status)}`}>
                    <Text className="text-label-sm font-label-sm uppercase tracking-wider" style={{ color: 'inherit' }}>
                      {engagement.status.replace('_', ' ')}
                    </Text>
                  </View>
                  <Text className={`text-body-sm font-body-sm ${missingCount > 0 ? 'text-[#DC2626] font-medium' : 'text-text-secondary'}`}>
                    {formatDueDate(engagement.due_date)}
                  </Text>
                </View>
                <Text className="text-headline-md font-headline-md text-on-surface">
                  {(engagement.services as any)?.name} {engagement.financial_year ? `- FY ${engagement.financial_year}` : ''}
                </Text>
                {engagement.period && (
                  <Text className="text-body-md font-body-md text-text-secondary mt-1">Period: {engagement.period}</Text>
                )}
              </View>
              <View className="hidden md:flex w-16 h-16 rounded-xl bg-surface-container-high items-center justify-center text-primary">
                <MaterialIcons name="receipt-long" size={32} color="#0038d1" />
              </View>
            </View>

            {/* Action Warning Banner */}
            {missingCount > 0 && (
              <View className="bg-[#ffdad6]/20 border border-[#ffdad6] rounded-lg p-4 flex-row items-start gap-4 z-10 relative">
                <MaterialIcons name="error" size={20} color="#DC2626" style={{ marginTop: 2 }} />
                <View className="flex-1">
                  <Text className="text-label-md font-label-md text-[#DC2626]">
                    Action Required: {missingCount} document{missingCount !== 1 ? 's' : ''} needed
                  </Text>
                  <Text className="text-body-sm font-body-sm text-[#434656] mt-1">
                    Please upload the requested documents below to proceed with your filing.
                  </Text>
                </View>
              </View>
            )}

            {/* Document Checklist */}
            <View className="mt-4 z-10 relative flex-col gap-4">
              <Text className="text-label-md font-label-md text-on-surface uppercase tracking-wider border-b border-border pb-2">
                Document Requirements
              </Text>
              
              {isDocsLoading ? (
                <ActivityIndicator color="#0038d1" />
              ) : documentRequests?.length === 0 ? (
                <Text className="text-text-secondary">No documents requested yet.</Text>
              ) : (
                documentRequests?.map((req) => {
                  const latestDoc = req.documents?.sort((a: any, b: any) => 
                    new Date(b.created_at).getTime() - new Date(a.created_at).getTime()
                  )[0]
                  
                  const displayStatus = !latestDoc ? 'awaiting_upload' 
                                      : latestDoc.status === 'pending' ? 'pending_review' 
                                      : latestDoc.status

                  const isRejected = displayStatus === 'rejected'
                  const isApproved = displayStatus === 'approved'
                  const isAwaiting = displayStatus === 'awaiting_upload'
                  const isPending = displayStatus === 'pending_review'

                  return (
                    <View 
                      key={req.id} 
                      className={`flex-col md:flex-row justify-between md:items-center gap-4 p-4 rounded-xl border ${
                        isRejected ? 'border-[#DC2626]/30 bg-surface' : 
                        isApproved ? 'border-border bg-surface-container-low opacity-80' : 
                        'border-border hover:shadow-md transition-shadow bg-surface'
                      }`}
                    >
                      <View className="flex-row items-start gap-3 flex-1">
                        <View className={`w-8 h-8 rounded-full flex items-center justify-center mt-0.5 ${
                          isRejected ? 'bg-[#ffdad6] text-[#DC2626]' :
                          isApproved ? 'bg-[#16A34A]/10 text-[#16A34A]' :
                          isPending ? 'bg-[#0038d1]/10 text-[#0038d1]' :
                          'bg-surface-container text-[#434656]'
                        }`}>
                          <MaterialIcons 
                            name={isApproved ? "check" : isRejected ? "close" : isPending ? "hourglass-empty" : "description"} 
                            size={16} 
                            color="inherit" 
                          />
                        </View>
                        <View className="flex-1">
                          <Text className={`text-body-md font-body-md font-medium ${isApproved ? 'text-on-surface line-through decoration-[#434656]' : 'text-on-surface'}`}>
                            {req.title} {req.is_required && !isApproved && <Text className="text-[#DC2626]">*</Text>}
                          </Text>
                          {req.description && !isRejected && !isApproved && (
                            <Text className="text-body-sm font-body-sm text-text-secondary mt-0.5">{req.description}</Text>
                          )}
                          
                          {isRejected && (
                            <View className="bg-[#ffdad6]/20 border-l-2 border-[#DC2626] p-2 mt-2 rounded-r">
                              <Text className="text-body-sm font-body-sm text-[#DC2626] font-medium">Rejected</Text>
                              {latestDoc?.rejection_reason && (
                                <Text className="text-body-sm font-body-sm text-[#434656] mt-1">{latestDoc.rejection_reason}</Text>
                              )}
                            </View>
                          )}
                          {isPending && (
                            <Text className="text-body-sm font-body-sm text-[#0038d1] mt-0.5 font-medium">Uploaded, pending review.</Text>
                          )}
                          {isApproved && (
                            <Text className="text-body-sm font-body-sm text-[#16A34A] mt-0.5 font-medium">Verified successfully.</Text>
                          )}
                        </View>
                      </View>

                      {/* Actions */}
                      <View className="w-full md:w-auto">
                        {(isAwaiting || isRejected || isPending) && (
                          <TouchableOpacity 
                            className={`px-4 py-2 rounded-lg flex-row items-center justify-center gap-2 w-full transition-colors ${
                              isAwaiting ? 'bg-primary hover:bg-primary/90' :
                              'bg-surface hover:bg-surface-container border border-border'
                            }`}
                            onPress={() => handlePickDocument(req.id)}
                            disabled={uploadingDocId === req.id}
                          >
                            {uploadingDocId === req.id ? (
                              <ActivityIndicator color={isAwaiting ? "white" : "#0038d1"} size="small" />
                            ) : (
                              <>
                                <MaterialIcons 
                                  name={isAwaiting ? "upload-file" : "find-replace"} 
                                  size={16} 
                                  color={isAwaiting ? "#ffffff" : "#0038d1"} 
                                />
                                <Text className={`font-label-md text-label-md ${isAwaiting ? 'text-white' : 'text-primary'}`}>
                                  {isAwaiting ? 'Upload File' : 'Replace File'}
                                </Text>
                              </>
                            )}
                          </TouchableOpacity>
                        )}

                        {isApproved && (
                          <TouchableOpacity 
                            className="px-4 py-2 flex-row items-center justify-center gap-2 w-full hover:bg-surface-container rounded-lg"
                            onPress={() => handleDownload(latestDoc?.storage_path)}
                          >
                            <MaterialIcons name="visibility" size={16} color="#747688" />
                            <Text className="text-text-secondary font-label-md text-label-md">View</Text>
                          </TouchableOpacity>
                        )}
                      </View>
                    </View>
                  )
                })
              )}
            </View>

          </View>
        </View>
      </ScrollView>
    </SafeAreaView>
  )
}
