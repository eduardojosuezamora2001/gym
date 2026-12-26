import type { Context } from "hono"
import { publicDb } from "../config/supabase"
import { publicCatalog } from "../repositories/catalog"
import { dbResult } from "../repositories/database"
import { listResource } from "../repositories/lists"
import { runAction } from "../services/actions"
import type { ApiContext } from "../types/context"
export async function catalog(c: Context) {
  return c.json(await publicCatalog(publicDb))
}
export async function session(c: Context<ApiContext>) {
  const account = c.get("account"),
    db = c.get("db")
  const member = dbResult(
    await db
      .from("miembros")
      .select("id,nombre,apellido1,apellido2,codigo")
      .eq("auth_id", account.id)
      .maybeSingle()
  )
  return c.json({ account, member })
}
export async function list(c: Context<ApiContext, "/data/:resource">) {
  return c.json(
    await listResource(
      c.get("db"),
      c.get("account"),
      c.req.param("resource"),
      c.req.query()
    )
  )
}
export async function action(c: Context<ApiContext, "/actions/:action">) {
  return c.json(
    await runAction(
      c.get("db"),
      c.get("account"),
      c.req.param("action"),
      await c.req.json()
    )
  )
}
