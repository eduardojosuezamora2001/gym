import type { SupabaseClient } from "@supabase/supabase-js"
import { HTTPException } from "hono/http-exception"
import { dbResult, removeRow, rpc, saveRow } from "../repositories/database"
import { requireRole } from "../middlewares/auth"
import { schemas } from "../schemas/actions"
import { crm, staff } from "../types/context"
import type { Account } from "../types/context"
import { inviteAccount, inviteMember } from "./accounts"
export async function runAction(
  db: SupabaseClient,
  account: Account,
  action: string,
  body: unknown
) {
  switch (action) {
    case "register": {
      requireRole(account, staff)
      const p = schemas.register.parse(body)
      const data = await rpc(db, "registrar_miembro", {
        p_nombre: p.nombre,
        p_apellido1: p.apellido1,
        p_apellido2: p.apellido2,
        p_telefono: p.telefono,
        p_correo: p.correo,
      })
      let invitationError: string | null = null
      if (p.correo) {
        try {
          await inviteMember(db, data.id)
        } catch (error) {
          invitationError =
            error instanceof Error
              ? error.message
              : "No se pudo enviar la invitación"
        }
      }
      return { member: data, invitationError }
    }
    case "inviteMember":
      requireRole(account, staff)
      return inviteMember(db, schemas.inviteMember.parse(body).miembro_id)
    case "updateMember": {
      requireRole(account, crm)
      const p = schemas.updateMember.parse(body)
      return rpc(db, "actualizar_miembro", {
        p_id: p.id,
        p_nombre: p.nombre,
        p_apellido1: p.apellido1,
        p_apellido2: p.apellido2,
        p_telefono: p.telefono,
        p_correo: p.correo,
      })
    }
    case "inviteStaff": {
      requireRole(account, ["administrador"])
      const p = schemas.inviteStaff.parse(body)
      return inviteAccount(p.correo, p.nombre, p.rol)
    }
    case "renewalStart":
      requireRole(account, staff)
      return rpc(db, "inicio_renovacion", {
        p_members: schemas.renewalStart.parse(body).miembros,
      })
    case "charge": {
      requireRole(account, staff)
      const p = schemas.charge.parse(body)
      return rpc(db, "renovar_plan", {
        p_plan: p.plan_id,
        p_members: p.miembros,
        p_start: p.inicio,
        p_method: p.metodo,
        p_request: p.request_id,
      })
    }
    case "check":
      requireRole(account, staff)
      return rpc(db, "chequear_entrada", {
        p_code: schemas.check.parse(body).codigo,
      })
    case "freeze": {
      requireRole(account, crm)
      const p = schemas.freeze.parse(body)
      return rpc(db, "congelar_membresia", {
        p_id: p.membresia_id,
        p_freeze: p.congelar,
        p_reason: p.motivo,
      })
    }
    case "closure": {
      requireRole(account, ["administrador"])
      const p = schemas.closure.parse(body)
      return rpc(db, "cambiar_cierre", {
        p_close: p.cerrar,
        p_until: p.hasta,
        p_reason: p.motivo,
      })
    }
    case "changeRole": {
      requireRole(account, ["administrador"])
      const p = schemas.changeRole.parse(body)
      return rpc(db, "cambiar_rol", {
        p_user: p.id,
        p_role: p.rol,
        p_active: p.activo,
      })
    }
    case "plan": {
      requireRole(account, ["administrador"])
      const { id, ...p } = schemas.plan.parse(body)
      return saveRow(db, "planes", p, id)
    }
    case "note": {
      requireRole(account, crm)
      return saveRow(db, "notas_crm", {
        ...schemas.note.parse(body),
        autor_id: account.id,
      })
    }
    case "routine": {
      requireRole(account, ["miembro", "entrenador"])
      const p = schemas.routine.parse(body)
      return rpc(db, "guardar_rutina", {
        p_id: p.id ?? null,
        p_member: p.miembro_id,
        p_title: p.titulo,
        p_level: p.nivel,
        p_duration: p.duracion_min,
        p_exercises: p.ejercicios,
      })
    }
    case "removeRoutine":
      requireRole(account, ["miembro", "entrenador"])
      return removeRow(db, "rutinas", schemas.removeRoutine.parse(body).id)
    case "addClient":
      requireRole(account, ["entrenador"])
      return rpc(db, "agregar_cliente", {
        p_code: schemas.addClient.parse(body).codigo,
      })
    case "removeClient":
      requireRole(account, ["entrenador"])
      return removeRow(
        db,
        "entrenador_clientes",
        schemas.removeClient.parse(body).id
      )
    case "trainer": {
      requireRole(account, ["entrenador"])
      const { id, ...p } = schemas.trainer.parse(body)
      return saveRow(db, "entrenadores", p, id)
    }
    case "trainerPlan": {
      requireRole(account, ["entrenador"])
      const { id, ...p } = schemas.trainerPlan.parse(body)
      return saveRow(db, "planes_entrenador", p, id)
    }
    case "removeTrainerPlan":
      requireRole(account, ["entrenador"])
      return removeRow(
        db,
        "planes_entrenador",
        schemas.removeTrainerPlan.parse(body).id
      )
    case "profile":
      requireRole(account, ["miembro"])
      return dbResult(
        await db
          .from("perfiles_fisicos")
          .upsert(schemas.profile.parse(body), { onConflict: "miembro_id" })
          .select()
          .single()
      )
    case "weight":
      requireRole(account, ["miembro"])
      return dbResult(
        await db
          .from("mediciones")
          .upsert(schemas.weight.parse(body), {
            onConflict: "miembro_id,fecha",
          })
          .select()
          .single()
      )
    case "schedule": {
      requireRole(account, ["administrador"])
      const { id, ...p } = schemas.schedule.parse(body)
      return saveRow(db, "horarios", p, id)
    }
    case "holiday": {
      requireRole(account, ["administrador"])
      const { id, ...p } = schemas.holiday.parse(body)
      return saveRow(db, "feriados", p, id)
    }
    case "removeHoliday":
      requireRole(account, ["administrador"])
      return removeRow(db, "feriados", schemas.removeHoliday.parse(body).id)
    default:
      throw new HTTPException(404, { message: "Operación no encontrada" })
  }
}
