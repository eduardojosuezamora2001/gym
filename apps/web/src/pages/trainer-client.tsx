import { lazy, useState } from "react"
import { Link, useParams } from "react-router-dom"
import { Button } from "@workspace/ui/components/button"
import { Page } from "@/components/layout/page"
import { FilterLayout } from "@/components/shared/filter-layout"
import { Message, LoadingList } from "@/components/shared/feedback"
import { useAuth } from "@/components/auth-provider"
import { useRequest } from "@/hooks/use-request"
import { getPage } from "@/services/api"
import { fullName } from "@/lib/format"
import { RoutineCard } from "@/components/shared/routine-card"
import type { TrainerClient, Routine } from "@/types/domain"
const PhysicalReadout = lazy(() =>
  import("@/components/features/profile/physical-readout").then((m) => ({
    default: m.PhysicalReadout,
  }))
)

export default function TrainerClientPage() {
  const { id } = useParams(),
    auth = useAuth().info!
  const [revision, setRevision] = useState(0)
  const result = useRequest(
    (signal) =>
      getPage<TrainerClient>(
        "clientes",
        { miembro_id: id ?? "" },
        0,
        1,
        signal
      ),
    `trainer-client-${id}`
  )
  const client = result.data?.items[0]
  if (result.loading) return <LoadingList />
  if (result.error || !client || !id)
    return <Message error>{result.error ?? "Cliente no disponible"}</Message>
  return (
    <Page
      title={client.miembros ? fullName(client.miembros) : "Cliente"}
      actions={
        <>
          <Button
            variant="outline"
            render={<Link to="/entrenador" />}
            nativeButton={false}
          >
            Volver
          </Button>
          <Button
            render={<Link to={`/rutinas/nueva?miembro=${id}`} />}
            nativeButton={false}
          >
            Nueva rutina
          </Button>
        </>
      }
    >
      <FilterLayout<Routine>
        title="Rutinas creadas para este cliente"
        resource="rutinas"
        fixedFilters={{ miembro_id: id, autor_id: auth.account.id }}
        revision={revision}
        getKey={(r) => r.id}
        layout="grid"
        renderItem={(r) => (
          <RoutineCard
            routine={r}
            accountId={auth.account.id}
            onRemoved={() => setRevision((v) => v + 1)}
          />
        )}
      />
      <PhysicalReadout memberId={id} readOnly />
    </Page>
  )
}
