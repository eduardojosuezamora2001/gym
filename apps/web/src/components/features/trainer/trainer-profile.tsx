import { useState } from "react"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { FormDialog } from "@/components/shared/form-dialog"
import { ActionForm, formValues } from "@/components/shared/action-form"
import { TextField, TextAreaField } from "@/components/shared/fields"
import { Message } from "@/components/shared/feedback"
import { action } from "@/services/api"
import { crc } from "@/lib/format"
import type { Trainer, TrainerPlan } from "@/types/domain"

function TrainerPlanForm({
  trainerId,
  plan,
  onDone,
}: {
  trainerId: string
  plan: TrainerPlan | null
  onDone: () => void
}) {
  return (
    <ActionForm
      submitLabel="Guardar plan"
      success=""
      onSubmit={async (data) => {
        await action("trainerPlan", {
          ...formValues(data),
          entrenador_id: trainerId,
          id: plan?.id,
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
      <TextField
        label="Precio (CRC)"
        name="precio"
        type="number"
        min={0}
        step="0.01"
        defaultValue={plan?.precio}
        required
      />
    </ActionForm>
  )
}
export function TrainerProfile({
  trainer,
  onDone,
}: {
  trainer: Trainer
  onDone: () => void
}) {
  const [editing, setEditing] = useState<TrainerPlan | null | undefined>(
    undefined
  )
  const [error, setError] = useState("")
  return (
    <div className="grid items-start gap-4 lg:grid-cols-2">
      <Card>
        <CardHeader>
          <CardTitle>Mi perfil</CardTitle>
          <CardDescription>
            Tu perfil es visible en el directorio.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ActionForm
            submitLabel="Guardar perfil"
            onSubmit={async (data) => {
              await action("trainer", { id: trainer.id, ...formValues(data) })
              onDone()
            }}
          >
            <TextField
              label="Nombre"
              name="nombre"
              defaultValue={trainer.nombre}
              required
            />
            <TextField
              label="Especialidad"
              name="especialidad"
              defaultValue={trainer.especialidad}
            />
            <TextAreaField
              label="Información"
              name="informacion"
              defaultValue={trainer.informacion}
            />
            <TextField
              label="Foto (URL)"
              name="foto_url"
              type="url"
              defaultValue={trainer.foto_url ?? ""}
            />
          </ActionForm>
        </CardContent>
      </Card>
      <Card>
        <CardHeader>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <CardTitle>Mis planes</CardTitle>
              <CardDescription>
                Los clientes te pagan directamente.
              </CardDescription>
            </div>
            <Button onClick={() => setEditing(null)}>Agregar plan</Button>
          </div>
        </CardHeader>
        <CardContent>
          {trainer.planes_entrenador.map((p) => (
            <div
              key={p.id}
              className="flex flex-wrap justify-between gap-3 rounded-lg border border-border p-3"
            >
              <div>
                <p className="font-semibold">{p.titulo}</p>
                <p>{crc(p.precio)}</p>
              </div>
              <div className="flex gap-2">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setEditing(p)}
                >
                  Editar
                </Button>
                <Button
                  variant="destructive"
                  size="sm"
                  onClick={async () => {
                    try {
                      await action("removeTrainerPlan", { id: p.id })
                      onDone()
                    } catch (e) {
                      setError(e instanceof Error ? e.message : "Error")
                    }
                  }}
                >
                  Quitar
                </Button>
              </div>
            </div>
          ))}
          {!trainer.planes_entrenador.length ? (
            <p className="text-muted-foreground">Aún no hay planes.</p>
          ) : null}
          {error ? <Message error>{error}</Message> : null}
        </CardContent>
      </Card>
      <FormDialog
        open={editing !== undefined}
        onClose={() => setEditing(undefined)}
        title="Plan del entrenador"
      >
        {editing !== undefined ? (
          <TrainerPlanForm
            key={editing?.id ?? "new"}
            trainerId={trainer.id}
            plan={editing}
            onDone={() => {
              setEditing(undefined)
              onDone()
            }}
          />
        ) : null}
      </FormDialog>
    </div>
  )
}
