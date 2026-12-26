import { useState } from "react"
import { Button } from "@workspace/ui/components/button"
import { FieldGroup } from "@workspace/ui/components/field"
import { FilterLayout } from "@/components/shared/filter-layout"
import { ActionForm, formValues } from "@/components/shared/action-form"
import { TextField, SwitchField } from "@/components/shared/fields"
import { Message } from "@/components/shared/feedback"
import { FormDialog } from "@/components/shared/form-dialog"
import { action } from "@/services/api"
import { days, formatDate, today } from "@/lib/format"
import type { Holiday, Schedule } from "@/types/domain"

function ScheduleForm({
  schedule,
  holiday,
  onDone,
}: {
  schedule?: Schedule
  holiday?: Holiday | null
  onDone: () => void
}) {
  const regular = !!schedule
  const [closed, setClosed] = useState(
    schedule?.cerrado ?? holiday?.cerrado ?? false
  )
  const source = schedule ?? holiday
  return (
    <ActionForm
      submitLabel="Guardar horario"
      success=""
      onSubmit={async (data) => {
        const v = formValues(data)
        const payload = {
          id: source?.id,
          cerrado: closed,
          apertura: closed ? null : v.apertura,
          cierre: closed ? null : v.cierre,
        }
        await action(
          regular ? "schedule" : "holiday",
          regular
            ? { ...payload, dia: schedule.dia }
            : { ...payload, fecha: v.fecha, descripcion: v.descripcion }
        )
        onDone()
      }}
    >
      {regular ? (
        <p className="font-semibold">{days[schedule.dia]}</p>
      ) : (
        <>
          <TextField
            label="Fecha"
            name="fecha"
            type="date"
            defaultValue={holiday?.fecha ?? today()}
            required
          />
          <TextField
            label="Descripción"
            name="descripcion"
            defaultValue={holiday?.descripcion}
            required
          />
        </>
      )}
      <SwitchField
        label="Cerrado"
        checked={closed}
        onCheckedChange={setClosed}
      />
      {!closed ? (
        <FieldGroup className="grid gap-3 sm:grid-cols-2">
          <TextField
            label="Apertura"
            name="apertura"
            type="time"
            defaultValue={source?.apertura?.slice(0, 5) ?? "06:00"}
            required
          />
          <TextField
            label="Cierre"
            name="cierre"
            type="time"
            defaultValue={source?.cierre?.slice(0, 5) ?? "21:00"}
            required
          />
        </FieldGroup>
      ) : null}
    </ActionForm>
  )
}
export function ScheduleAdmin() {
  const [revision, setRevision] = useState(0)
  const [schedule, setSchedule] = useState<Schedule | null>(null)
  const [holiday, setHoliday] = useState<Holiday | null | undefined>(undefined)
  const [error, setError] = useState("")
  const refresh = () => setRevision((v) => v + 1)
  return (
    <>
      <div className="grid gap-4 lg:grid-cols-2">
        <FilterLayout<Schedule>
          title="Horario semanal"
          resource="horarios"
          revision={revision}
          getKey={(s) => s.id}
          renderItem={(s) => (
            <div className="flex justify-between gap-3 rounded-lg border border-border p-3">
              <div>
                <p className="font-semibold">{days[s.dia]}</p>
                <p className="text-muted-foreground">
                  {s.cerrado
                    ? "Cerrado"
                    : `${s.apertura?.slice(0, 5)} – ${s.cierre?.slice(0, 5)}`}
                </p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSchedule(s)}
              >
                Editar
              </Button>
            </div>
          )}
        />
        <FilterLayout<Holiday>
          title="Feriados y excepciones"
          resource="feriados"
          revision={revision}
          actions={
            <Button onClick={() => setHoliday(null)}>Agregar feriado</Button>
          }
          getKey={(h) => h.id}
          renderItem={(h) => (
            <div className="flex flex-wrap justify-between gap-3 rounded-lg border border-border p-3">
              <div>
                <p className="font-semibold">
                  {h.descripcion} · {formatDate(h.fecha)}
                </p>
                <p className="text-muted-foreground">
                  {h.cerrado
                    ? "Cerrado"
                    : `${h.apertura?.slice(0, 5)} – ${h.cierre?.slice(0, 5)}`}
                </p>
              </div>
              <div className="flex gap-2">
                <Button
                  size="sm"
                  variant="outline"
                  onClick={() => setHoliday(h)}
                >
                  Editar
                </Button>
                <Button
                  size="sm"
                  variant="destructive"
                  onClick={async () => {
                    try {
                      await action("removeHoliday", { id: h.id })
                      refresh()
                    } catch (e) {
                      setError(e instanceof Error ? e.message : "Error")
                    }
                  }}
                >
                  Quitar
                </Button>
              </div>
            </div>
          )}
        />
      </div>
      {error ? <Message error>{error}</Message> : null}
      <FormDialog
        title="Editar horario"
        open={!!schedule}
        onClose={() => setSchedule(null)}
      >
        {schedule ? (
          <ScheduleForm
            key={schedule.id}
            schedule={schedule}
            onDone={() => {
              setSchedule(null)
              refresh()
            }}
          />
        ) : null}
      </FormDialog>
      <FormDialog
        title="Horario especial"
        open={holiday !== undefined}
        onClose={() => setHoliday(undefined)}
      >
        {holiday !== undefined ? (
          <ScheduleForm
            key={holiday?.id ?? "new"}
            holiday={holiday}
            onDone={() => {
              setHoliday(undefined)
              refresh()
            }}
          />
        ) : null}
      </FormDialog>
    </>
  )
}
