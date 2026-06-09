import { useEffect } from 'react'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import { queryClient } from '@/lib/react-query'

export function useSupabaseRealtime() {
  const { session, role } = useAuthStore()

  useEffect(() => {
    if (!session?.user) return

    // 1. Subscribe to engagement changes
    const engagementsSub = supabase.channel('engagements_channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'engagements' }, (payload) => {
        console.log('Realtime engagements update:', payload)
        
        // Invalidate relevant queries based on role
        if (role === 'admin') {
          queryClient.invalidateQueries({ queryKey: ['admin_dashboard_stats'] })
          queryClient.invalidateQueries({ queryKey: ['admin_clients'] })
        } else if (role === 'consultant') {
          queryClient.invalidateQueries({ queryKey: ['consultant_engagements', session.user.id] })
        } else if (role === 'client') {
          queryClient.invalidateQueries({ queryKey: ['client_engagements'] })
        }
        
        // Always try to invalidate specific engagement if we are viewing it
        if (payload.new && 'id' in payload.new) {
          queryClient.invalidateQueries({ queryKey: ['engagement', payload.new.id] })
          queryClient.invalidateQueries({ queryKey: ['client_engagement', payload.new.id] })
        }
      })
      .subscribe()

    // 2. Subscribe to document_requests changes
    const documentsSub = supabase.channel('documents_channel')
      .on('postgres_changes', { event: '*', schema: 'public', table: 'document_requests' }, (payload) => {
        console.log('Realtime documents update:', payload)
        
        // Find which engagement this belongs to and invalidate its document list
        const engagementId = (payload.new as any)?.engagement_id || (payload.old as any)?.engagement_id
        if (engagementId) {
          queryClient.invalidateQueries({ queryKey: ['document_requests', engagementId] })
          queryClient.invalidateQueries({ queryKey: ['client_document_requests', engagementId] })
        }
      })
      .subscribe()

    return () => {
      supabase.removeChannel(engagementsSub)
      supabase.removeChannel(documentsSub)
    }
  }, [session?.user.id, role])
}
