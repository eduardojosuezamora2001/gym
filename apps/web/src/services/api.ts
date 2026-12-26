import { supabase } from "@/lib/supabase"
import type { Catalog, PageResult, SessionInfo } from "@/types/domain"
const base = import.meta.env.VITE_API_URL ?? "/api"
export class ApiError extends Error {
  readonly status: number
  constructor(message: string, status: number) {
    super(message)
    this.status = status
  }
}
async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string | null
): Promise<T> {
  const access =
    token === undefined
      ? (await supabase.auth.getSession()).data.session?.access_token
      : token
  const response = await fetch(`${base}${path}`, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      ...(access ? { Authorization: `Bearer ${access}` } : {}),
      ...options.headers,
    },
  })
  const data = await response.json().catch(() => ({
    message: "No se recibió una respuesta válida del servidor",
  }))
  if (!response.ok)
    throw new ApiError(data.message || "Error de conexión", response.status)
  return data as T
}
export const getCatalog = (signal?: AbortSignal) =>
  request<Catalog>("/catalog", { signal }, null)
export const getSessionInfo = (token: string, signal?: AbortSignal) =>
  request<SessionInfo>("/session", { signal }, token)
export function getPage<T>(
  resource: string,
  filters: Record<string, string> = {},
  offset = 0,
  limit = 20,
  signal?: AbortSignal
) {
  const params = new URLSearchParams({
    ...filters,
    offset: String(offset),
    limit: String(limit),
  })
  return request<PageResult<T>>(`/data/${resource}?${params}`, { signal })
}
export function action<T = unknown>(
  name: string,
  body: unknown,
  signal?: AbortSignal
) {
  return request<T>(`/actions/${name}`, {
    signal,
    method: "POST",
    body: JSON.stringify(body),
  })
}
