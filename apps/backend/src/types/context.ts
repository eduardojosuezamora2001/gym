import type { SupabaseClient } from "@supabase/supabase-js"
export const roles = [
  "miembro",
  "empleado",
  "guarda",
  "entrenador",
  "administrador",
] as const
export type Role = (typeof roles)[number]
export type Account = {
  id: string
  correo: string
  nombre: string
  rol: Role
  activo: boolean
}
export type ApiContext = { Variables: { db: SupabaseClient; account: Account } }
export const staff: Role[] = ["administrador", "empleado", "guarda"]
export const crm: Role[] = ["administrador", "empleado"]
