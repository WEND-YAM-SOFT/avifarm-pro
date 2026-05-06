import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = 'https://ijzdxiktpaguvxbdtbji.supabase.co'
const SUPABASE_ANON_KEY = 'sb_publishable_i4T2FgB-jCfNTRZysgXVAg_gYxEmO8F'

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY)
