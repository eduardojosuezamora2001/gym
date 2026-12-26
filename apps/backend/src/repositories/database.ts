import type { PostgrestError, SupabaseClient } from "@supabase/supabase-js"
import { HTTPException } from "hono/http-exception"
export function dbResult<T>(result: {
  data: T
  error: PostgrestError | null
}): T {
  if (result.error) {
    const { code, message } = result.error
    const status =
      code === "42501"
        ? 403
        : code === "23505"
          ? 409
          : code === "P0002"
            ? 404
            : code === "P0001" || code.startsWith("22") || code.startsWith("23")
              ? 400
              : 502
    throw new HTTPException(status, {
      message:
        status === 502
          ? "No fue posible completar la operación en la base de datos"
          : message,
    })
  }
  return result.data
}
export async function rpc(
  db: SupabaseClient,
  name: string,
  body: Record<string, unknown>
) {
  return dbResult(await db.rpc(name, body))
}
export async function saveRow(
  db: SupabaseClient,
  table: string,
  body: Record<string, unknown>,
  id?: string
) {
  if (id)
    return dbResult(
      await db.from(table).update(body).eq("id", id).select().single()
    )
  return dbResult(await db.from(table).insert(body).select().single())
}
export async function removeRow(db: SupabaseClient, table: string, id: string) {
  return dbResult(
    await db.from(table).delete().eq("id", id).select("id").single()
  )
}
