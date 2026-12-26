import { useState } from "react"
import { Link } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Message } from "./feedback"
import { FormDialog } from "./form-dialog"
import { ActionForm } from "./action-form"
import { action } from "@/services/api"
import type { Routine } from "@/types/domain"
export function RoutineCard({
  routine,
  accountId,
  onRemoved,
}: {
  routine: Routine
  accountId: string
  onRemoved: () => void
}) {
  const [confirm, setConfirm] = useState(false)
  const owned = routine.autor_id === accountId
  return (
    <Card className="h-full">
      <CardHeader>
        <div className="flex flex-wrap gap-2">
          <Badge variant="outline" className="capitalize">
            {routine.nivel}
          </Badge>
          <Badge variant="secondary">{routine.duracion_min} min</Badge>
        </div>
        <CardTitle className="text-xl font-bold">{routine.titulo}</CardTitle>
        <CardDescription>
          {owned ? "Creada por ti" : "Creada por tu entrenador · solo lectura"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {routine.ejercicios
          .slice()
          .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
          .map((e, i) => (
            <div
              key={e.id ?? i}
              className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-2"
            >
              <span className="font-medium">{e.nombre}</span>
              <span className="text-muted-foreground">
                {e.series} × {e.repeticiones}
              </span>
              {e.video_url && /^https?:\/\//i.test(e.video_url) ? (
                <a
                  className="text-primary underline"
                  href={e.video_url}
                  target="_blank"
                  rel="noreferrer"
                >
                  Video guía
                </a>
              ) : null}
            </div>
          ))}
      </CardContent>
      {owned ? (
        <CardFooter className="flex flex-wrap gap-2">
          <Button
            variant="outline"
            render={<Link to={`/rutinas/${routine.id}/editar`} />}
            nativeButton={false}
          >
            Editar rutina
          </Button>
          <Button variant="destructive" onClick={() => setConfirm(true)}>
            Eliminar
          </Button>
        </CardFooter>
      ) : null}
      <FormDialog
        open={confirm}
        title="Eliminar rutina"
        onClose={() => setConfirm(false)}
        description={`Se eliminará ${routine.titulo} y sus ejercicios.`}
      >
        <ActionForm
          submitLabel="Eliminar definitivamente"
          success=""
          onSubmit={async () => {
            await action("removeRoutine", { id: routine.id })
            setConfirm(false)
            onRemoved()
          }}
        >
          <Message>Confirma que deseas eliminar la rutina.</Message>
        </ActionForm>
      </FormDialog>
    </Card>
  )
}
