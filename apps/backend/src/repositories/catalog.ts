import type { SupabaseClient } from "@supabase/supabase-js"
import { dbResult } from "./database"
export async function publicCatalog(db: SupabaseClient) {
  const results = await Promise.all([
    db.from("planes").select("*").eq("activo", true).order("precio"),
    db.from("horarios").select("*").order("dia"),
    db
      .from("feriados")
      .select("*")
      .gte(
        "fecha",
        new Date().toLocaleDateString("en-CA", {
          timeZone: "America/Costa_Rica",
        })
      )
      .order("fecha"),
    db
      .from("cierres")
      .select("id,desde,hasta,motivo")
      .order("desde", { ascending: false })
      .limit(20),
  ])
  const [planes, horarios, feriados, cierres] = results.map((result) =>
    dbResult(result)
  )
  return { planes, horarios, feriados, cierres }
}
