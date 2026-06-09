import { create } from 'zustand'
import { Session } from '@supabase/supabase-js'
import { supabase } from '@/lib/supabase'
import type { Database } from '@/types/supabase'

type UserRole = Database['public']['Enums']['user_role']

interface AuthState {
  session: Session | null
  role: UserRole | null
  firmId: string | null
  isInitialized: boolean
  initialize: () => Promise<void>
  signOut: () => Promise<void>
}

export const useAuthStore = create<AuthState>((set) => ({
  session: null,
  role: null,
  firmId: null,
  isInitialized: false,

  initialize: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()

      let role: UserRole | null = null
      let firmId: string | null = null
      if (session?.user) {
        const { data } = await supabase
          .from('profiles')
          .select('role, firm_id')
          .eq('id', session.user.id)
          .single()
        role = data?.role ?? null
        firmId = data?.firm_id ?? null
      }

      set({ session, role, firmId, isInitialized: true })
    } catch (error) {
      console.error('Error initializing auth:', error)
      set({ session: null, role: null, firmId: null, isInitialized: true })
    }
  },

  signOut: async () => {
    try {
      const { data: { session } } = await supabase.auth.getSession()
      if (session?.user) {
        await supabase
          .from('profiles')
          .update({ expo_push_token: null })
          .eq('id', session.user.id)
      }
      await supabase.auth.signOut()
      set({ session: null, role: null, firmId: null })
    } catch (error) {
      console.error('Error signing out:', error)
    }
  },
}))
