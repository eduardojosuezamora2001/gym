import { adminDb } from "../config/supabase"
import { inviteAccount } from "../services/accounts"
import { dbResult } from "../repositories/database"
import { z } from "zod"

const email = z.email().parse(Bun.argv[2])
const name = z
  .string()
  .trim()
  .min(1)
  .max(150)
  .parse(Bun.argv[3] ?? email.split("@")[0])
const admin = adminDb()
const existing = dbResult(
  await admin
    .from("usuarios")
    .select("id,correo")
    .eq("rol", "administrador")
    .eq("activo", true)
)
if (existing?.length) {
  throw new Error(
    "Ya existe un administrador activo. Usa el CRM para administrar las cuentas."
  )
}
await inviteAccount(email, name, "administrador")
const account = dbResult(
  await admin
    .from("usuarios")
    .select("rol,activo")
    .eq("correo", email.toLowerCase())
    .single()
)
if (account?.rol !== "administrador" || !account.activo)
  throw new Error("La cuenta existe pero no quedó vinculada como administrador")
console.log(
  "Primera cuenta administradora vinculada. Se envió el enlace de contraseña."
)
