import { createMiddleware } from "hono/factory"
import { HTTPException } from "hono/http-exception"
import { publicDb, userDb } from "../config/supabase"
import type { Account, ApiContext, Role } from "../types/context"
export const authenticate = createMiddleware<ApiContext>(async (c, next) => {
  const token = c.req.header("Authorization")?.match(/^Bearer (.+)$/i)?.[1]
  if (!token)
    throw new HTTPException(401, { message: "Inicia sesión para continuar" })
  const { data, error } = await publicDb.auth.getUser(token)
  if (error || !data.user)
    throw new HTTPException(401, { message: "Sesión inválida o vencida" })
  const db = userDb(token)
  const account = await db
    .from("usuarios")
    .select("*")
    .eq("id", data.user.id)
    .maybeSingle()
  if (account.error)
    throw new HTTPException(502, {
      message: "No fue posible verificar tu cuenta",
    })
  if (!account.data?.activo)
    throw new HTTPException(403, {
      message: "Tu cuenta aún no está activa. Contacta al gimnasio.",
    })
  c.set("db", db)
  c.set("account", account.data as Account)
  await next()
})
export function requireRole(account: Account, allowed: readonly Role[]) {
  if (!allowed.includes(account.rol))
    throw new HTTPException(403, {
      message: "No tienes permiso para realizar esta operación",
    })
}
