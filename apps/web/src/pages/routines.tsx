import { useState } from "react"
import { Link } from "react-router-dom"
import { Button } from "@workspace/ui/components/button"
import { Page } from "@/components/layout/page"
import { useAuth } from "@/components/auth-provider"
import { FilterLayout } from "@/components/shared/filter-layout"
import { RoutineCard } from "@/components/shared/routine-card"
import { levelOptions } from "@/lib/format"
import type { Routine } from "@/types/domain"

export default function RoutinesPage() {
  const auth = useAuth().info!
  const [revision, setRevision] = useState(0)
  const trainer = auth.account.rol === "entrenador"
  return (
    <Page
      title="Lista de rutinas"
      actions={
        trainer ? (
          <Button render={<Link to="/entrenador" />} nativeButton={false}>
            Mis clientes
          </Button>
        ) : auth.member ? (
          <Button render={<Link to="/rutinas/nueva" />} nativeButton={false}>
            Nueva rutina
          </Button>
        ) : null
      }
    >
      <FilterLayout<Routine>
        resource="rutinas"
        title={trainer ? "Rutinas de mis clientes" : "Mis rutinas"}
        revision={revision}
        layout="grid"
        filters={[
          { key: "q", label: "Buscar rutina", type: "search" },
          {
            key: "nivel",
            label: "Nivel",
            type: "select",
            options: levelOptions,
          },
        ]}
        fixedFilters={
          trainer
            ? { autor_id: auth.account.id }
            : auth.member
              ? { miembro_id: auth.member.id }
              : {}
        }
        getKey={(r) => r.id}
        renderItem={(r) => (
          <RoutineCard
            routine={r}
            accountId={auth.account.id}
            onRemoved={() => setRevision((v) => v + 1)}
          />
        )}
      />
    </Page>
  )
}
