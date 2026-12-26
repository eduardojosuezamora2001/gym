import { useState } from "react"
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { FieldGroup } from "@workspace/ui/components/field"
import { Page } from "@/components/layout/page"
import { useAuth } from "@/components/auth-provider"
import { ActionForm, formValues } from "@/components/shared/action-form"
import { TextField, SelectField } from "@/components/shared/fields"
import { Message, LoadingList } from "@/components/shared/feedback"
import { getPage, action } from "@/services/api"
import { useRequest } from "@/hooks/use-request"
import { levelOptions } from "@/lib/format"
import type { Routine, Exercise } from "@/types/domain"

type ExerciseDraft = Exercise & { draftId: string }
const emptyExercise = (): ExerciseDraft => ({
  draftId: crypto.randomUUID(),
  nombre: "",
  series: 3,
  repeticiones: 10,
  video_url: "",
})
function RoutineForm({
  routine,
  memberId,
}: {
  routine?: Routine
  memberId: string
}) {
  const navigate = useNavigate(),
    auth = useAuth().info!
  const [exercises, setExercises] = useState<ExerciseDraft[]>(() =>
    routine
      ? routine.ejercicios
          .slice()
          .sort((a, b) => (a.orden ?? 0) - (b.orden ?? 0))
          .map((e) => ({ ...e, draftId: e.id ?? crypto.randomUUID() }))
      : [emptyExercise()]
  )
  function update(id: string, changes: Partial<ExerciseDraft>) {
    setExercises((previous) =>
      previous.map((e) => (e.draftId === id ? { ...e, ...changes } : e))
    )
  }
  return (
    <Page
      title={routine ? "Editar rutina" : "Nueva rutina"}
      description={
        auth.account.rol === "entrenador"
          ? "Rutina para tu cliente. Solo tú podrás modificarla."
          : "Crea tu rutina y añade los ejercicios."
      }
      actions={
        <Button
          variant="outline"
          render={
            <Link
              to={
                auth.account.rol === "entrenador" ? "/entrenador" : "/rutinas"
              }
            />
          }
          nativeButton={false}
        >
          Volver
        </Button>
      }
    >
      <ActionForm
        submitLabel="Guardar rutina"
        success=""
        onSubmit={async (data) => {
          await action("routine", {
            ...formValues(data),
            id: routine?.id,
            miembro_id: memberId,
            ejercicios: exercises.map(
              ({ nombre, series, repeticiones, video_url }) => ({
                nombre,
                series,
                repeticiones,
                video_url,
              })
            ),
          })
          navigate(
            auth.account.rol === "entrenador" ? "/entrenador" : "/rutinas"
          )
        }}
      >
        <Card>
          <CardHeader>
            <CardTitle>Información de la rutina</CardTitle>
          </CardHeader>
          <CardContent>
            <FieldGroup className="grid gap-4 sm:grid-cols-3">
              <TextField
                label="Título de la rutina"
                name="titulo"
                defaultValue={routine?.titulo}
                required
              />
              <SelectField
                label="Nivel"
                name="nivel"
                options={levelOptions}
                defaultValue={routine?.nivel ?? "principiante"}
              />
              <TextField
                label="Duración (minutos)"
                name="duracion_min"
                defaultValue={routine?.duracion_min ?? 45}
                min={1}
                type="number"
                required
              />
            </FieldGroup>
          </CardContent>
        </Card>
        {exercises.map((exercise, index) => (
          <Card key={exercise.draftId}>
            <CardHeader>
              <div className="flex items-center justify-between gap-3">
                <CardTitle>Ejercicio {index + 1}</CardTitle>
                {exercises.length > 1 ? (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() =>
                      setExercises((previous) =>
                        previous.filter((e) => e.draftId !== exercise.draftId)
                      )
                    }
                  >
                    Quitar ejercicio
                  </Button>
                ) : null}
              </div>
            </CardHeader>
            <CardContent>
              <FieldGroup>
                <TextField
                  label="Nombre del ejercicio"
                  value={exercise.nombre}
                  onChange={(e) =>
                    update(exercise.draftId, { nombre: e.target.value })
                  }
                  required
                />
                <FieldGroup className="grid grid-cols-2 gap-4">
                  <TextField
                    label="Series"
                    type="number"
                    min={1}
                    max={100}
                    value={exercise.series}
                    onChange={(e) =>
                      update(exercise.draftId, {
                        series: Number(e.target.value),
                      })
                    }
                    required
                  />
                  <TextField
                    label="Repeticiones"
                    type="number"
                    min={1}
                    max={1000}
                    value={exercise.repeticiones}
                    onChange={(e) =>
                      update(exercise.draftId, {
                        repeticiones: Number(e.target.value),
                      })
                    }
                    required
                  />
                </FieldGroup>
                <TextField
                  label="Video guía (enlace opcional)"
                  type="url"
                  value={exercise.video_url ?? ""}
                  onChange={(e) =>
                    update(exercise.draftId, { video_url: e.target.value })
                  }
                />
              </FieldGroup>
            </CardContent>
          </Card>
        ))}
        <Button
          variant="outline"
          type="button"
          onClick={() =>
            setExercises((previous) => [...previous, emptyExercise()])
          }
        >
          + Agregar ejercicio
        </Button>
      </ActionForm>
    </Page>
  )
}
export default function RoutineEditorPage() {
  const { id } = useParams(),
    [search] = useSearchParams(),
    auth = useAuth().info!
  const existing = useRequest(
    (signal) =>
      id
        ? getPage<Routine>("rutinas", { id }, 0, 1, signal)
        : Promise.resolve(null),
    id ?? "new"
  )
  if (existing.loading) return <LoadingList />
  if (existing.error) return <Message error>{existing.error}</Message>
  const routine = existing.data?.items[0]
  if (id && (!routine || routine.autor_id !== auth.account.id))
    return <Message error>Solo el autor puede modificar esta rutina.</Message>
  const memberId =
    routine?.miembro_id ??
    (auth.account.rol === "entrenador"
      ? search.get("miembro")
      : auth.member?.id)
  if (!memberId)
    return (
      <Card>
        <CardHeader>
          <CardTitle>Selecciona un cliente</CardTitle>
          <CardDescription>
            Necesitas una persona registrada para crear una rutina.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <Button
            render={
              <Link
                to={
                  auth.account.rol === "entrenador"
                    ? "/entrenador"
                    : "/membresia"
                }
              />
            }
            nativeButton={false}
          >
            Volver
          </Button>
        </CardContent>
      </Card>
    )
  return (
    <RoutineForm key={id ?? memberId} routine={routine} memberId={memberId} />
  )
}
