import { createClient } from '@supabase/supabase-js'

const supabaseUrl = process.env.EXPO_PUBLIC_SUPABASE_URL
const supabaseAnonKey = process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY

const supabase = createClient(supabaseUrl, supabaseAnonKey)

async function testEngagement() {
  console.log('Logging in as admin...')
  const { data: authData, error: authErr } = await supabase.auth.signInWithPassword({
    email: 'admin@taxzone.in',
    password: 'TaxZone@2024!'
  })
  if (authErr) throw authErr
  console.log('Logged in successfully. UID:', authData.user.id)

  console.log('Fetching client and service...')
  const { data: client } = await supabase.from('clients').select('id').limit(1).single()
  const { data: service } = await supabase.from('services').select('id, name').limit(1).single()

  console.log(`Creating engagement for client ${client.id} and service ${service.name}...`)
  
  const { data: engId, error: createErr } = await supabase.rpc('create_engagement_with_templates', {
    p_client_id: client.id,
    p_service_id: service.id,
    p_consultant_id: null,
    p_financial_year: '2024-25',
    p_period: 'Q1',
    p_due_date: '2024-12-31'
  })
  
  if (createErr) throw createErr
  console.log('Engagement created with ID:', engId)

  const { data: docs, error: docErr } = await supabase.from('document_requests').select('title, is_required').eq('engagement_id', engId)
  if (docErr) throw docErr

  console.log(`Found ${docs.length} auto-generated document requests:`)
  console.log(docs)
}

testEngagement().catch(console.error)
