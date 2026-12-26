import type { SupabaseClient } from "@supabase/supabase-js"
import { HTTPException } from "hono/http-exception"
import { z } from "zod"
import { roles, staff, crm } from "../types/context"
import type { Account, Role } from "../types/context"
import { requireRole } from "../middlewares/auth"
import { dbResult } from "./database"
type Definition = {
  table: string
  roles: readonly Role[]
  select?: string
  search?: string
  filters?: readonly string[]
  sort?: string
  ascending?: boolean
  memberTable?: string
  key?: string
}
const definitions = {
  miembros: {
    table: "v_miembros",
    roles: staff,
    search: "busqueda",
    filters: ["estado", "id"],
    sort: "nombre_completo",
    ascending: true,
  },
  membresias: {
    table: "v_membresias",
    roles,
    search: "plan_titulo",
    filters: ["estado", "id"],
    memberTable: "v_membresias_por_miembro",
  },
  pagos: {
    table: "v_pagos",
    roles,
    filters: ["metodo", "membresia_id"],
    memberTable: "v_pagos_por_miembro",
    sort: "fecha",
  },
  entradas: {
    table: "entradas",
    roles,
    filters: ["miembro_id", "permitida"],
    sort: "fecha_hora",
  },
  congelamientos: {
    table: "v_congelamientos",
    roles: staff,
    filters: ["membresia_id"],
    sort: "desde",
  },
  notas: {
    table: "v_notas_crm",
    roles: crm,
    filters: ["miembro_id"],
    search: "texto",
  },
  planes: {
    table: "planes",
    roles,
    search: "titulo",
    filters: [
      "activo",
      "es_promocion",
      "id",
      "duracion_dias",
      "cantidad_personas",
    ],
    sort: "precio",
    ascending: true,
  },
  cuentas: {
    table: "usuarios",
    roles: ["administrador"],
    search: "nombre",
    filters: ["rol", "activo", "id"],
    sort: "nombre",
    ascending: true,
  },
  entrenadores: {
    table: "entrenadores",
    roles,
    select: "*,planes_entrenador(*)",
    search: "nombre",
    filters: ["auth_id", "id"],
    sort: "nombre",
    ascending: true,
  },
  clientes: {
    table: "entrenador_clientes",
    roles: ["entrenador", "miembro"],
    select:
      "*,miembros(id,nombre,apellido1,apellido2,codigo),entrenadores(id,nombre)",
    filters: ["entrenador_id", "miembro_id"],
  },
  rutinas: {
    table: "rutinas",
    roles,
    select: "*,ejercicios(*)",
    search: "titulo",
    filters: ["miembro_id", "autor_id", "nivel", "id"],
  },
  perfil: {
    table: "perfiles_fisicos",
    roles: ["miembro", "entrenador"],
    filters: ["miembro_id"],
    key: "miembro_id",
  },
  mediciones: {
    table: "mediciones",
    roles: ["miembro", "entrenador"],
    filters: ["miembro_id", "fecha"],
    sort: "fecha",
  },
  horarios: {
    table: "horarios",
    roles: ["administrador"],
    sort: "dia",
    ascending: true,
  },
  feriados: {
    table: "feriados",
    roles: ["administrador"],
    search: "descripcion",
    sort: "fecha",
  },
  cierres: { table: "cierres", roles: ["administrador"], sort: "desde" },
} satisfies Record<string, Definition>
const paramsSchema = z.object({
  offset: z.coerce.number().int().min(0).default(0),
  limit: z.coerce.number().int().min(1).max(100).default(20),
  q: z.string().max(150).optional(),
})
const uuid = z.uuid()
export async function listResource(
  db: SupabaseClient,
  account: Account,
  name: string,
  params: Record<string, string>
) {
  if (!Object.hasOwn(definitions, name))
    throw new HTTPException(404, { message: "Lista no encontrada" })
  const definition: Definition = definitions[name as keyof typeof definitions]
  requireRole(account, definition.roles)
  const { offset, limit, q } = paramsSchema.parse(params)
  const memberId =
    definition.memberTable && params.miembro_id
      ? uuid.parse(params.miembro_id)
      : null
  let query = db
    .from(memberId ? definition.memberTable! : definition.table)
    .select(definition.select ?? "*", { count: "exact" })
  if (memberId) query = query.eq("miembro_id", memberId)
  if (name === "membresias" && params.vigente === "true") {
    query = query.in("estado", ["activa", "por_vencer", "congelada"])
  }
  if (q?.trim() && definition.search) {
    const term = q.trim().replace(/[%_\\]/g, "\\$&")
    query = query.ilike(definition.search, `%${term}%`)
  }
  for (const key of definition.filters ?? []) {
    if (params[key] !== undefined && params[key] !== "") {
      if (key === "id" || key.endsWith("_id")) uuid.parse(params[key])
      if (key === "fecha") z.iso.date().parse(params[key])
      if (key === "duracion_dias" || key === "cantidad_personas")
        z.coerce.number().int().positive().parse(params[key])
      query = query.eq(key, params[key])
    }
  }
  const sort = definition.sort ?? "created_at"
  const key = definition.key ?? "id"
  const result = await query
    .order(sort, { ascending: definition.ascending ?? false })
    .order(key)
    .range(offset, offset + limit - 1)
  const items = dbResult(result) ?? []
  const total = result.count ?? items.length
  return {
    items,
    total,
    nextOffset: offset + items.length < total ? offset + items.length : null,
  }
}
