import { z } from "zod"
import { roles } from "../types/context"
const id = z.uuid()
const text = (max: number) => z.string().trim().min(1).max(max)
const optionalUrl = z
  .union([z.url({ protocol: /^https?$/ }), z.literal(""), z.null()])
  .transform((v) => v || null)
const nullableEmail = z
  .union([z.email(), z.literal(""), z.null()])
  .transform((v) => (v ? v.toLowerCase() : null))
const date = z.iso.date()
const money = z.coerce.number().positive().max(9999999999)
const method = z.enum(["efectivo", "sinpe", "tarjeta"])
const time = z.string().regex(/^\d{2}:\d{2}(:\d{2})?$/)
export const schemas = {
  register: z.object({
    nombre: text(100),
    apellido1: text(100),
    apellido2: text(100),
    telefono: text(30).min(7),
    correo: nullableEmail,
  }),
  updateMember: z.object({
    id,
    nombre: text(100),
    apellido1: text(100),
    apellido2: text(100),
    telefono: text(30).min(7),
    correo: nullableEmail,
  }),
  inviteMember: z.object({ miembro_id: id }),
  inviteStaff: z.object({
    nombre: text(150),
    correo: z.email(),
    rol: z.enum(roles).exclude(["miembro"]),
  }),
  renewalStart: z.object({ miembros: z.array(id).min(1).max(100) }),
  charge: z.object({
    plan_id: id,
    miembros: z.array(id).min(1).max(100),
    inicio: z.iso.date(),
    metodo: method,
    request_id: id,
  }),
  check: z.object({ codigo: z.string().regex(/^\d{6}$/) }),
  freeze: z
    .object({
      membresia_id: id,
      congelar: z.boolean(),
      motivo: z.string().trim().max(500),
    })
    .refine((v) => !v.congelar || Boolean(v.motivo), {
      message: "Indique un motivo",
    }),
  closure: z.object({
    cerrar: z.boolean(),
    hasta: date.nullable(),
    motivo: z.string().trim().max(500),
  }),
  changeRole: z.object({ id, rol: z.enum(roles), activo: z.boolean() }),
  plan: z.object({
    id: id.optional(),
    titulo: text(100),
    descripcion: z.string().max(2000),
    precio: money,
    duracion_dias: z.coerce.number().int().min(1).max(3650),
    cantidad_personas: z.coerce.number().int().min(1).max(100),
    imagen_url: optionalUrl,
    es_promocion: z.boolean(),
    activo: z.boolean(),
  }),
  note: z.object({ miembro_id: id, texto: text(4000) }),
  routine: z.object({
    id: id.optional(),
    miembro_id: id,
    titulo: text(150),
    nivel: z.enum(["principiante", "intermedio", "avanzado"]),
    duracion_min: z.coerce.number().int().min(1).max(600),
    ejercicios: z
      .array(
        z.object({
          nombre: text(150),
          series: z.coerce.number().int().min(1).max(100),
          repeticiones: z.coerce.number().int().min(1).max(1000),
          video_url: optionalUrl,
        })
      )
      .min(1)
      .max(100),
  }),
  removeRoutine: z.object({ id }),
  addClient: z.object({ codigo: z.string().regex(/^\d{6}$/) }),
  removeClient: z.object({ id }),
  trainer: z.object({
    id,
    nombre: text(150),
    especialidad: z.string().max(150),
    informacion: z.string().max(2000),
    foto_url: optionalUrl,
  }),
  trainerPlan: z.object({
    id: id.optional(),
    entrenador_id: id,
    titulo: text(100),
    precio: z.coerce.number().min(0).max(9999999999),
  }),
  removeTrainerPlan: z.object({ id }),
  profile: z.object({
    miembro_id: id,
    altura_cm: z.coerce.number().min(50).max(300),
  }),
  weight: z.object({
    miembro_id: id,
    fecha: date,
    peso_kg: z.coerce.number().min(10).max(500),
  }),
  schedule: z.object({
    id: id.optional(),
    dia: z.coerce.number().int().min(0).max(6),
    apertura: time.nullable(),
    cierre: time.nullable(),
    cerrado: z.boolean(),
  }),
  holiday: z.object({
    id: id.optional(),
    fecha: date,
    descripcion: text(150),
    apertura: time.nullable(),
    cierre: time.nullable(),
    cerrado: z.boolean(),
  }),
  removeHoliday: z.object({ id }),
}
