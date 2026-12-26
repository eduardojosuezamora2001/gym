import { Link } from "react-router-dom"
import { Button } from "@workspace/ui/components/button"
import { FilterLayout } from "@/components/shared/filter-layout"
import { StatusBadge } from "@/components/shared/feedback"
import { formatDate, statusOptions } from "@/lib/format"
import type { Member } from "@/types/domain"

export function ClientList() {
  return (
    <FilterLayout<Member>
      title="Clientes"
      description="Consulta el estado y la ficha de cada miembro."
      resource="miembros"
      filters={[
        {
          key: "q",
          label: "Buscar",
          type: "search",
          placeholder: "Código, correo o nombre",
        },
        {
          key: "estado",
          label: "Membresía",
          type: "select",
          options: statusOptions,
        },
      ]}
      getKey={(m) => m.id}
      renderItem={(m) => (
        <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-border p-4">
          <div>
            <p className="font-semibold">{m.nombre_completo}</p>
            <p className="text-sm text-muted-foreground">
              {m.codigo} · {m.correo ?? m.telefono}
            </p>
            <p className="text-sm text-muted-foreground">
              {m.plan_titulo ?? "Sin plan"} ·{" "}
              {m.estado === "pendiente"
                ? `Inicio previsto el ${formatDate(m.inicio)}`
                : `Vence ${formatDate(m.vence)}`}
            </p>
          </div>
          <div className="flex items-center gap-3">
            <StatusBadge status={m.estado} />
            <Button
              size="sm"
              variant="outline"
              render={<Link to={`/crm/miembros/${m.id}`} />}
              nativeButton={false}
            >
              Ver ficha
            </Button>
          </div>
        </div>
      )}
    />
  )
}
