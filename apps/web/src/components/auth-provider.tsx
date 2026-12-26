import {
  createContext,
  useContext,
  useEffect,
  useState,
  useCallback,
} from "react"
import type { ReactNode } from "react"
import type { Session } from "@supabase/supabase-js"
import { supabase } from "@/lib/supabase"
import { getSessionInfo } from "@/services/api"
import { useRequest } from "@/hooks/use-request"
import type { SessionInfo } from "@/types/domain"
type AuthState = {
  session: Session | null
  info: SessionInfo | null
  loading: boolean
  error?: string
  refresh: () => void
}
const AuthContext = createContext<AuthState>({
  session: null,
  info: null,
  loading: true,
  refresh: () => {},
})
export function AuthProvider({ children }: { children: ReactNode }) {
  const [session, setSession] = useState<Session | null>(null)
  const [initialized, setInitialized] = useState(false)
  const [revision, setRevision] = useState(0)
  const refresh = useCallback(() => setRevision((value) => value + 1), [])
  useEffect(() => {
    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, current) => {
      setSession(current)
      setInitialized(true)
    })
    return () => subscription.unsubscribe()
  }, [])
  const token = session?.access_token
  const profile = useRequest(
    (signal) => (token ? getSessionInfo(token, signal) : Promise.resolve(null)),
    `${token ?? "anonymous"}:${revision}`
  )
  return (
    <AuthContext.Provider
      value={{
        session,
        info: profile.data ?? null,
        loading: !initialized || (!!token && profile.loading),
        error: profile.error,
        refresh,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}
export const useAuth = () => useContext(AuthContext)
