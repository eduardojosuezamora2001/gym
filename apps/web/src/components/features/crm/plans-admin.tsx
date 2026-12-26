import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { FieldGroup } from "@workspace/ui/components/field"
import { FilterLayout } from "@/components/shared/filter-layout"
import { ActionForm, formValues } from "@/components/shared/action-form"
import {
  TextField,
  TextAreaField,
  SwitchField,
} from "@/components/shared/fields"
import { FormDialog } from "@/components/shared/form-dialog"
import { action } from "@/services/api"
import { booleanOptions, crc } from "@/lib/format"
import type { Plan } from "@/types/domain"

function PlanForm({ plan, onDone }: { plan: Plan | null; onDone: () => void }) {
  const [active, setActive] = useState(plan?.activo ?? true)
  const [promotion, setPromotion] = useState(plan?.es_promocion ?? false)
  return (
    <ActionForm
      submitLabel="Guardar plan"
      success=""
      onSubmit={async (data) => {
        await action("plan", {
          ...formValues(data),
          id: plan?.id,
          activo: active,
          es_promocion: promotion,
        })
        onDone()
      }}
    >
      <TextField
        label="Título"
        name="titulo"
        defaultValue={plan?.titulo}
        required
      />
      <TextAreaField
        label="Descripción"
        name="descripcion"
        defaultValue={plan?.descripcion ?? ""}
      />
      <FieldGroup className="grid gap-3 sm:grid-cols-2">
        <TextField
          label="Precio (CRC)"
          name="precio"
          type="number"
          min={1}
          step="0.01"
          defaultValue={plan?.precio}
          required
        />
        <TextField
          label="Duración (días)"
          name="duracion_dias"
          type="number"
          min={1}
          defaultValue={plan?.duracion_dias}
          required
        />
        <TextField
          label="Cantidad de personas"
          name="cantidad_personas"
          type="number"
          min={1}
          defaultValue={plan?.cantidad_personas ?? 1}
          required
        />
        <TextField
          label="Imagen (URL)"
          name="imagen_url"
          type="url"
          defaultValue={plan?.imagen_url ?? ""}
        />
      </FieldGroup>
      <SwitchField
        label="Promoción"
        checked={promotion}
        onCheckedChange={setPromotion}
      />
      <SwitchField
        label="Plan activo"
        checked={active}
        onCheckedChange={setActive}
      />
    </ActionForm>
  )
}
export function PlansAdmin() {
  const [revision, setRevision] = useState(0)
  const [editing, setEditing] = useState<Plan | null | undefined>(undefined)
  return (
    <>
      <FilterLayout<Plan>
        title="Planes y promociones"
        resource="planes"
        revision={revision}
        actions={<Button onClick={() => setEditing(null)}>Nuevo plan</Button>}
        filters={[
          { key: "q", label: "Buscar plan", type: "search" },
          { key: "duracion_dias", label: "Duración (días)", type: "number" },
          {
            key: "activo",
            label: "Activo",
            type: "select",
            options: booleanOptions,
          },
          {
            key: "es_promocion",
            label: "Promoción",
            type: "select",
            options: booleanOptions,
          },
        ]}
        getKey={(p) => p.id}
        renderItem={(p) => (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
            <div>
              <p className="font-semibold">
                {p.titulo} · {crc(p.precio)}
              </p>
              <p className="text-sm text-muted-foreground">
                {p.duracion_dias} días · {p.cantidad_personas} personas ·{" "}
                {p.descripcion}
              </p>
            </div>
            <div className="flex items-center gap-2">
              {p.es_promocion ? <Badge>Promoción</Badge> : null}
              <Badge variant={p.activo ? "secondary" : "outline"}>
                {p.activo ? "Activo" : "Inactivo"}
              </Badge>
              <Button variant="outline" size="sm" onClick={() => setEditing(p)}>
                Editar
              </Button>
            </div>
          </div>
        )}
      />
      <FormDialog
        open={editing !== undefined}
        title={editing ? "Editar plan" : "Nuevo plan o promoción"}
        onClose={() => setEditing(undefined)}
      >
        {editing !== undefined ? (
          <PlanForm
            key={editing?.id ?? "new"}
            plan={editing}
            onDone={() => {
              setEditing(undefined)
              setRevision((v) => v + 1)
            }}
          />
        ) : null}
      </FormDialog>
    </>
  )
}
