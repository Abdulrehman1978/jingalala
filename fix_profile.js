const { createClient } = require('@supabase/supabase-js');
require('dotenv').config({ path: '.env.local' });

const supabase = createClient(
  process.env.EXPO_PUBLIC_SUPABASE_URL,
  process.env.EXPO_PUBLIC_SUPABASE_ANON_KEY
);

async function fixProfile() {
  console.log('Logging in as admin to get auth...');
  // We need to bypass RLS to update a profile or use a service key.
  // Since we only have anon key, we'll login as the test admin first, or just run a direct SQL query if we had access.
  // Wait, RLS on profiles: a user can update their own profile?
  // Let's check RLS on profiles using Supabase RPC or just login as the user.
  // We don't have the user's password (magic link used).
  
  // Actually, we can just use the admin user to update? No, RLS might prevent it.
  // Is there a service role key in .env? Let's read .env
  
  // Let's fetch the first firm
  const { data: firms } = await supabase.from('firms').select('*');
  console.log('Firms:', firms);
  
  // Let's fetch the user
  const { data: profiles } = await supabase.from('profiles').select('*').eq('email', 'abdulrehmansatkut59@gmail.com');
  console.log('Profile before:', profiles);

  // If we can't update, we'll write an RPC function in postgres via the dashboard if needed.
  // Let's just output the state first.
}

fixProfile().catch(console.error);
