import { useState } from "react"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@workspace/ui/components/card"
import { FilterLayout } from "@/components/shared/filter-layout"
import { ActionForm, formValues } from "@/components/shared/action-form"
import { TextField, TextAreaField } from "@/components/shared/fields"
import { Message, LoadingList } from "@/components/shared/feedback"
import { action, getPage } from "@/services/api"
import { useRequest } from "@/hooks/use-request"
import { formatDate, today } from "@/lib/format"
import type { Closure } from "@/types/domain"

export function ClosuresAdmin() {
  const [revision, setRevision] = useState(0)
  const closure = useRequest(
    (signal) => getPage<Closure>("cierres", {}, 0, 100, signal),
    `closures-${revision}`
  )
  const active = closure.data?.items.find(
    (c) => c.desde <= today() && (!c.hasta || c.hasta > today())
  )
  return (
    <div className="flex flex-col gap-4">
      <Card>
        <CardHeader>
          <CardTitle>Cierre del gimnasio</CardTitle>
          <CardDescription>
            Los días cerrados se agregan al vencimiento de las membresías
            vigentes.
          </CardDescription>
        </CardHeader>
        <CardContent>
          {closure.loading ? (
            <LoadingList />
          ) : closure.error ? (
            <Message error>{closure.error}</Message>
          ) : active ? (
            <>
              <Message>
                Cerrado desde {formatDate(active.desde)}.{" "}
                {active.hasta
                  ? `Reapertura ${formatDate(active.hasta)}`
                  : "Hasta nuevo aviso."}
              </Message>
              <ActionForm
                submitLabel="Reabrir gimnasio"
                success="Gimnasio abierto."
                onSubmit={async () => {
                  await action("closure", {
                    cerrar: false,
                    hasta: null,
                    motivo: "",
                  })
                  setRevision((v) => v + 1)
                }}
              >
                <span className="text-sm text-muted-foreground">
                  La reapertura finaliza el cierre general.
                </span>
              </ActionForm>
            </>
          ) : (
            <ActionForm
              submitLabel="Cerrar gimnasio"
              success="Cierre registrado."
              onSubmit={async (data) => {
                const v = formValues(data)
                await action("closure", {
                  cerrar: true,
                  hasta: v.hasta || null,
                  motivo: v.motivo,
                })
                setRevision((v) => v + 1)
              }}
            >
              <TextField
                label="Fecha de reapertura (opcional)"
                name="hasta"
                type="date"
                min={today()}
              />
              <TextAreaField label="Motivo" name="motivo" required />
            </ActionForm>
          )}
        </CardContent>
      </Card>
      <FilterLayout<Closure>
        title="Historial de cierres"
        resource="cierres"
        revision={revision}
        getKey={(c) => c.id}
        renderItem={(c) => (
          <div className="rounded-lg border border-border p-3">
            <p className="font-semibold">{c.motivo || "Cierre general"}</p>
            <p className="text-muted-foreground">
              {formatDate(c.desde)} –{" "}
              {c.hasta ? formatDate(c.hasta) : "Sin fecha de reapertura"}
            </p>
          </div>
        )}
      />
    </div>
  )
}
