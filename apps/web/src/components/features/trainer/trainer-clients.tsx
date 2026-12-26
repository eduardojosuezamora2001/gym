import { useState } from "react"
import { Link } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { FilterLayout } from "@/components/shared/filter-layout"
import { FormDialog } from "@/components/shared/form-dialog"
import { ActionForm, formValues } from "@/components/shared/action-form"
import { TextField } from "@/components/shared/fields"
import { action } from "@/services/api"
import { fullName } from "@/lib/format"
import type { Trainer, TrainerClient } from "@/types/domain"

export function TrainerClients({ trainer }: { trainer: Trainer }) {
  const [revision, setRevision] = useState(0)
  const [removing, setRemoving] = useState<TrainerClient | null>(null)
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Agregar cliente</CardTitle>
          <CardDescription>
            Solicita el código de seis dígitos a tu cliente.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ActionForm
            submitLabel="Agregar cliente"
            success="Cliente agregado."
            onSubmit={async (data) => {
              await action("addClient", formValues(data))
              setRevision((v) => v + 1)
            }}
          >
            <TextField
              label="Código del cliente"
              name="codigo"
              inputMode="numeric"
              pattern="[0-9]{6}"
              maxLength={6}
              minLength={6}
              required
            />
          </ActionForm>
        </CardContent>
      </Card>
      <FilterLayout<TrainerClient>
        title="Mis clientes y rutinas"
        resource="clientes"
        fixedFilters={{ entrenador_id: trainer.id }}
        revision={revision}
        getKey={(c) => c.id}
        renderItem={(c) => (
          <div className="flex flex-wrap justify-between gap-4 rounded-lg border border-border p-3">
            <div>
              <p className="font-semibold">
                {c.miembros ? fullName(c.miembros) : "Cliente"}
              </p>
              <p className="text-sm text-muted-foreground">
                {c.miembros?.codigo}
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="outline"
                render={<Link to={`/entrenador/cliente/${c.miembro_id}`} />}
                nativeButton={false}
              >
                Ver cliente
              </Button>
              <Button
                size="sm"
                render={<Link to={`/rutinas/nueva?miembro=${c.miembro_id}`} />}
                nativeButton={false}
              >
                Nueva rutina
              </Button>
              <Button size="sm" variant="ghost" onClick={() => setRemoving(c)}>
                Quitar
              </Button>
            </div>
          </div>
        )}
      />
      <FormDialog
        open={!!removing}
        title="Quitar cliente"
        description="Se finaliza la relación con el cliente. Su historial y rutinas se conservan."
        onClose={() => setRemoving(null)}
      >
        {removing ? (
          <ActionForm
            submitLabel="Quitar cliente"
            success=""
            onSubmit={async () => {
              await action("removeClient", { id: removing.id })
              setRemoving(null)
              setRevision((v) => v + 1)
            }}
          >
            <span>Confirma la operación.</span>
          </ActionForm>
        ) : null}
      </FormDialog>
    </div>
  )
}
