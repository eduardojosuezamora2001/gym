export type Role =
  "miembro" | "empleado" | "guarda" | "entrenador" | "administrador"
export type MembershipStatus =
  | "activa"
  | "por_vencer"
  | "vencida"
  | "congelada"
  | "pendiente"
  | "sin_membresia"
export type Account = {
  id: string
  nombre: string
  correo: string
  rol: Role
  activo: boolean
}
export type Member = {
  id: string
  nombre: string
  apellido1: string
  apellido2: string
  telefono: string
  correo: string | null
  codigo: string
  auth_id: string | null
  nombre_completo: string
  membresia_id: string | null
  plan_titulo: string | null
  inicio: string | null
  estado: MembershipStatus
  vence: string | null
  dias_restantes: number | null
}
export type SessionInfo = {
  account: Account
  member: Pick<
    Member,
    "id" | "nombre" | "apellido1" | "apellido2" | "codigo"
  > | null
}
export type Plan = {
  id: string
  titulo: string
  descripcion: string
  precio: number
  duracion_dias: number
  cantidad_personas: number
  imagen_url: string | null
  es_promocion: boolean
  activo: boolean
}
export type Membership = {
  id: string
  plan_titulo: string
  inicio: string
  vence: string
  precio_cobrado: number
  cantidad_personas: number
  estado: MembershipStatus
  dias_restantes: number
}
export type Payment = {
  id: string
  membresia_id: string
  monto: number
  metodo: "efectivo" | "sinpe" | "tarjeta"
  fecha: string
  registrado_por: string
  pagador_id: string | null
}
export type Entry = {
  id: string
  fecha_hora: string
  permitida: boolean
  motivo: string
}
export type Note = {
  id: string
  texto: string
  autor_id: string
  created_at: string
}
export type Freeze = {
  id: string
  desde: string
  hasta: string | null
  motivo: string
  registrado_por: string
}
export type Closure = {
  id: string
  desde: string
  hasta: string | null
  motivo: string
}
export type Schedule = {
  id: string
  dia: number
  apertura: string | null
  cierre: string | null
  cerrado: boolean
}
export type Holiday = {
  id: string
  fecha: string
  descripcion: string
  apertura: string | null
  cierre: string | null
  cerrado: boolean
}
export type Catalog = {
  planes: Plan[]
  horarios: Schedule[]
  feriados: Holiday[]
  cierres: Closure[]
}
export type TrainerPlan = {
  id: string
  entrenador_id: string
  titulo: string
  precio: number
}
export type Trainer = {
  id: string
  auth_id: string
  nombre: string
  especialidad: string
  informacion: string
  foto_url: string | null
  planes_entrenador: TrainerPlan[]
}
export type TrainerClient = {
  id: string
  entrenador_id: string
  miembro_id: string
  miembros: Pick<
    Member,
    "id" | "nombre" | "apellido1" | "apellido2" | "codigo"
  > | null
  entrenadores: Pick<Trainer, "id" | "nombre"> | null
}
export type Exercise = {
  id?: string
  nombre: string
  series: number
  repeticiones: number
  video_url: string | null
  orden?: number
}
export type Routine = {
  id: string
  titulo: string
  nivel: "principiante" | "intermedio" | "avanzado"
  duracion_min: number
  miembro_id: string
  autor_id: string
  ejercicios: Exercise[]
}
export type PhysicalProfile = { miembro_id: string; altura_cm: number }
export type Measurement = {
  id: string
  miembro_id: string
  fecha: string
  peso_kg: number
}
export type CheckResult = {
  permitida: boolean
  motivo: string
  nombre?: string
}
export type PageResult<T> = {
  items: T[]
  total: number
  nextOffset: number | null
}
