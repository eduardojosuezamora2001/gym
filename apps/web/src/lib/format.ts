import type { MembershipStatus } from "@/types/domain"
export const crc = (amount: number) =>
  new Intl.NumberFormat("es-CR", {
    style: "currency",
    currency: "CRC",
    maximumFractionDigits: 0,
  }).format(amount)
export const formatDate = (value: string | null | undefined) =>
  value
    ? new Intl.DateTimeFormat("es-CR", {
        dateStyle: "medium",
        timeZone: "America/Costa_Rica",
      }).format(
        new Date(value.length === 10 ? `${value}T12:00:00-06:00` : value)
      )
    : "—"
export const formatDateTime = (value: string) =>
  new Intl.DateTimeFormat("es-CR", {
    dateStyle: "short",
    timeStyle: "short",
    timeZone: "America/Costa_Rica",
  }).format(new Date(value))
export const today = () =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: "America/Costa_Rica",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date())
export const days = [
  "Domingo",
  "Lunes",
  "Martes",
  "Miércoles",
  "Jueves",
  "Viernes",
  "Sábado",
]
export const statusLabels: Record<MembershipStatus, string> = {
  activa: "Activa",
  por_vencer: "Por vencer",
  vencida: "Vencida",
  congelada: "Congelada",
  pendiente: "Pendiente",
  sin_membresia: "Sin membresía",
}
export const statusOptions = Object.entries(statusLabels).map(
  ([value, label]) => ({ value, label })
)
export const roleOptions = [
  { value: "miembro", label: "Miembro" },
  { value: "empleado", label: "Empleado" },
  { value: "guarda", label: "Guarda" },
  { value: "entrenador", label: "Entrenador" },
  { value: "administrador", label: "Administrador" },
]
export const paymentOptions = [
  { value: "efectivo", label: "Efectivo" },
  { value: "sinpe", label: "SINPE Móvil" },
  { value: "tarjeta", label: "Tarjeta" },
]
export const levelOptions = [
  { value: "principiante", label: "Principiante" },
  { value: "intermedio", label: "Intermedio" },
  { value: "avanzado", label: "Avanzado" },
]
export const booleanOptions = [
  { value: "true", label: "Sí" },
  { value: "false", label: "No" },
]
export const fullName = (person: {
  nombre: string
  apellido1: string
  apellido2: string
}) => [person.nombre, person.apellido1, person.apellido2].join(" ")
export const errorMessage = (error: unknown) =>
  error instanceof Error ? error.message : "Ocurrió un error"
