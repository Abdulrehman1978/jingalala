import '../global.css'
import { useEffect } from 'react'
import { Slot, useRouter, useSegments } from 'expo-router'
import { QueryClientProvider } from '@tanstack/react-query'
import Toast from 'react-native-toast-message'
import { supabase } from '@/lib/supabase'
import { useAuthStore } from '@/stores/auth'
import { queryClient } from '@/lib/react-query'
import { useSupabaseRealtime } from '@/hooks/useSupabaseRealtime'


export default function RootLayout() {
  const router = useRouter()
  const segments = useSegments()
  const { session, role, isInitialized, initialize } = useAuthStore()
  useSupabaseRealtime()

  useEffect(() => {
    initialize()

    const { data: { subscription } } = supabase.auth.onAuthStateChange(async (_event, session) => {
      if (session) {
        const { data } = await supabase
          .from('profiles')
          .select('role, firm_id')
          .eq('id', session.user.id)
          .single()
        useAuthStore.setState({ session, role: data?.role ?? null, firmId: data?.firm_id ?? null })
      } else {
        useAuthStore.setState({ session: null, role: null, firmId: null })
      }
    })

    return () => subscription.unsubscribe()
  }, [])

  useEffect(() => {
    if (!isInitialized) return

    // Prevent redirecting if we're in the middle of a Magic Link / OAuth flow on the web
    // because redirecting will drop the URL hash before Supabase can parse the session.
    if (typeof window !== 'undefined' && window.location.hash.includes('access_token')) {
      return
    }

    const inAuthGroup = segments[0] === '(auth)'
    
    // Only redirect if there is a definitive mismatch between session state and current route group
    if (!session && !inAuthGroup) {
      router.replace('/(auth)/login')
    } else if (session && inAuthGroup) {
      if (role === 'admin') router.replace('/(admin)')
      else if (role === 'consultant') router.replace('/(consultant)')
      else if (role === 'client') router.replace('/(client)')
    }
    // We intentionally removed 'segments' from the dependency array so it doesn't re-run on every navigation
  }, [session, role, isInitialized])

  return (
    <QueryClientProvider client={queryClient}>
      <Slot />
      <Toast />
    </QueryClientProvider>
  )
}
