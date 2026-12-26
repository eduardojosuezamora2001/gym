import { FilterLayout } from "./filter-layout"
import { StatusBadge } from "./feedback"
import { Badge } from "@workspace/ui/components/badge"
import type { Membership, Payment, Entry, Freeze } from "@/types/domain"
import {
  crc,
  formatDate,
  formatDateTime,
  paymentOptions,
  statusOptions,
} from "@/lib/format"
export function MembershipHistory({
  memberId,
  revision = 0,
}: {
  memberId: string
  revision?: number
}) {
  return (
    <FilterLayout<Membership>
      title="Historial de membresías"
      resource="membresias"
      fixedFilters={{ miembro_id: memberId }}
      revision={revision}
      filters={[
        {
          key: "estado",
          label: "Estado",
          type: "select",
          options: statusOptions,
        },
      ]}
      getKey={(m) => m.id}
      columns={[
        {
          key: "plan",
          header: "Plan",
          cell: (m) => <span className="font-semibold">{m.plan_titulo}</span>,
        },
        { key: "inicio", header: "Inicio", cell: (m) => formatDate(m.inicio) },
        { key: "vence", header: "Vence", cell: (m) => formatDate(m.vence) },
        { key: "precio", header: "Pago", cell: (m) => crc(m.precio_cobrado) },
        {
          key: "estado",
          header: "Estado",
          cell: (m) => <StatusBadge status={m.estado} />,
        },
      ]}
    />
  )
}
export function PaymentHistory({
  memberId,
  revision = 0,
}: {
  memberId: string
  revision?: number
}) {
  return (
    <FilterLayout<
      Payment & { registrado_nombre?: string; pagador_nombre?: string }
    >
      title="Historial de pagos"
      resource="pagos"
      fixedFilters={{ miembro_id: memberId }}
      revision={revision}
      filters={[
        {
          key: "metodo",
          label: "Método",
          type: "select",
          options: paymentOptions,
        },
      ]}
      getKey={(p) => p.id}
      columns={[
        { key: "fecha", header: "Fecha", cell: (p) => formatDateTime(p.fecha) },
        {
          key: "monto",
          header: "Monto",
          cell: (p) => <strong>{crc(p.monto)}</strong>,
        },
        {
          key: "metodo",
          header: "Método",
          cell: (p) => paymentOptions.find((o) => o.value === p.metodo)?.label,
        },
        {
          key: "pagador",
          header: "Pagador",
          cell: (p) =>
            p.pagador_id ? (p.pagador_nombre ?? "—") : "Plan compartido",
        },
        {
          key: "registrado",
          header: "Registrado por",
          cell: (p) => p.registrado_nombre ?? "Personal",
        },
      ]}
    />
  )
}
export function EntryHistory({
  memberId,
  revision = 0,
}: {
  memberId: string
  revision?: number
}) {
  return (
    <FilterLayout<Entry>
      title="Historial de entradas"
      resource="entradas"
      fixedFilters={{ miembro_id: memberId }}
      revision={revision}
      filters={[
        {
          key: "permitida",
          label: "Acceso",
          type: "select",
          options: [
            { value: "true", label: "Permitida" },
            { value: "false", label: "Denegada" },
          ],
        },
      ]}
      getKey={(e) => e.id}
      columns={[
        {
          key: "fecha",
          header: "Fecha",
          cell: (e) => formatDateTime(e.fecha_hora),
        },
        { key: "motivo", header: "Motivo", cell: (e) => e.motivo },
        {
          key: "estado",
          header: "Acceso",
          cell: (e) => (
            <Badge variant={e.permitida ? "secondary" : "destructive"}>
              {e.permitida ? "Permitida" : "Denegada"}
            </Badge>
          ),
        },
      ]}
    />
  )
}
export function FreezeHistory({
  membershipId,
  revision = 0,
}: {
  membershipId: string
  revision?: number
}) {
  return (
    <FilterLayout<Freeze & { registrado_nombre?: string }>
      title="Congelamientos individuales"
      resource="congelamientos"
      fixedFilters={{ membresia_id: membershipId }}
      revision={revision}
      getKey={(f) => f.id}
      columns={[
        { key: "desde", header: "Desde", cell: (f) => formatDate(f.desde) },
        {
          key: "hasta",
          header: "Hasta",
          cell: (f) => (f.hasta ? formatDate(f.hasta) : "Sin descongelar"),
        },
        { key: "motivo", header: "Motivo", cell: (f) => f.motivo },
        {
          key: "registrado",
          header: "Registrado por",
          cell: (f) => f.registrado_nombre ?? "Personal",
        },
      ]}
    />
  )
}
