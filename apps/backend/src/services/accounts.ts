import type { SupabaseClient } from "@supabase/supabase-js"
import { HTTPException } from "hono/http-exception"
import { adminDb, clientUrl, publicDb } from "../config/supabase"
import { dbResult, rpc } from "../repositories/database"
import type { Role } from "../types/context"
type Member = {
  id: string
  nombre: string
  apellido1: string
  apellido2: string
  correo: string | null
  auth_id: string | null
}

async function findInvitedUser(admin: SupabaseClient, email: string) {
  const perPage = 100
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage })
    if (error) throw new HTTPException(502, { message: error.message })
    const user = data.users.find(
      (candidate) =>
        candidate.email?.toLowerCase() === email && candidate.invited_at
    )
    if (user) return user
    if (data.users.length < perPage) return null
  }
}
export async function inviteAccount(
  email: string,
  name: string,
  role: Role,
  member: string | null = null
) {
  const admin = adminDb()
  const normalized = email.toLowerCase()
  const existing = dbResult(
    await admin
      .from("usuarios")
      .select("id,rol")
      .eq("correo", normalized)
      .maybeSingle()
  )
  let userId = existing?.id
  let resend = !!existing
  if (userId) {
    const { data, error } = await admin.auth.admin.getUserById(userId)
    if (error || data.user?.email?.toLowerCase() !== normalized) {
      throw new HTTPException(409, {
        message: "La cuenta de Auth no coincide con el correo registrado",
      })
    }
  }
  if (!userId) {
    const { data, error } = await admin.auth.admin.inviteUserByEmail(
      normalized,
      { redirectTo: `${clientUrl}/crear-contrasena` }
    )
    if (error || !data.user) {
      // A previous invitation may have created the Auth user before linking it.
      // Only recover an account previously invited by Supabase Auth.
      const invited = await findInvitedUser(admin, normalized)
      if (!invited) {
        throw new HTTPException(502, {
          message: error?.message ?? "No fue posible invitar la cuenta",
        })
      }
      userId = invited.id
      resend = true
    } else {
      userId = data.user.id
    }
  }
  await rpc(admin, "vincular_cuenta", {
    p_user: userId,
    p_email: normalized,
    p_name: name,
    p_role: existing?.rol ?? role,
    p_member: member,
  })
  if (resend) {
    const { error } = await publicDb.auth.resetPasswordForEmail(normalized, {
      redirectTo: `${clientUrl}/crear-contrasena`,
    })
    if (error) throw new HTTPException(502, { message: error.message })
  }
  return { id: userId, correo: normalized }
}
export async function inviteMember(db: SupabaseClient, memberId: string) {
  const member = dbResult(
    await db
      .from("miembros")
      .select("id,nombre,apellido1,apellido2,correo,auth_id")
      .eq("id", memberId)
      .single()
  ) as Member
  if (!member.correo)
    throw new Error("La persona no tiene un correo registrado")
  return inviteAccount(
    member.correo,
    [member.nombre, member.apellido1, member.apellido2].join(" "),
    "miembro",
    member.id
  )
}
