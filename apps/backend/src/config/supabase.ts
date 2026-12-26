import { createClient } from "@supabase/supabase-js"
const url = Bun.env.SUPABASE_URL
const key = Bun.env.SUPABASE_PUBLISHABLE_KEY
if (!url || !key)
  throw new Error("Configura SUPABASE_URL y SUPABASE_PUBLISHABLE_KEY")
const options = {
  auth: {
    persistSession: false,
    autoRefreshToken: false,
    detectSessionInUrl: false,
  },
}
export const publicDb = createClient(url, key, options)
export function userDb(token: string) {
  return createClient(url!, key!, {
    ...options,
    global: { headers: { Authorization: `Bearer ${token}` } },
  })
}
export function adminDb() {
  const secret = Bun.env.SUPABASE_SECRET_KEY
  if (!secret)
    throw new Error(
      "Falta SUPABASE_SECRET_KEY en el servidor para enviar invitaciones"
    )
  return createClient(url!, secret, options)
}
export const clientUrl = Bun.env.WEB_URL ?? "http://localhost:5173"
