import { useState } from "react"
import { Link } from "react-router-dom"
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@workspace/ui/components/tabs"
import { Button } from "@workspace/ui/components/button"
import { Page } from "@/components/layout/page"
import { Message, LoadingList } from "@/components/shared/feedback"
import { useAuth } from "@/components/auth-provider"
import { useRequest } from "@/hooks/use-request"
import { getPage } from "@/services/api"
import { TrainerProfile } from "@/components/features/trainer/trainer-profile"
import { TrainerClients } from "@/components/features/trainer/trainer-clients"
import type { Trainer } from "@/types/domain"

export default function TrainerPanelPage() {
  const auth = useAuth().info!
  const [revision, setRevision] = useState(0)
  const { data, error, loading } = useRequest(
    (signal) =>
      getPage<Trainer>(
        "entrenadores",
        { auth_id: auth.account.id },
        0,
        1,
        signal
      ),
    `trainer-${auth.account.id}-${revision}`
  )
  const trainer = data?.items[0]
  return (
    <Page
      title="Panel del entrenador"
      actions={
        <Button
          variant="outline"
          render={<Link to="/entrenadores" />}
          nativeButton={false}
        >
          Ver directorio
        </Button>
      }
    >
      {loading ? (
        <LoadingList />
      ) : error ? (
        <Message error>{error}</Message>
      ) : trainer ? (
        <Tabs defaultValue="clientes">
          <TabsList>
            <TabsTrigger value="clientes">Mis clientes y rutinas</TabsTrigger>
            <TabsTrigger value="perfil">Mi perfil y planes</TabsTrigger>
          </TabsList>
          <TabsContent value="clientes">
            <TrainerClients trainer={trainer} />
          </TabsContent>
          <TabsContent value="perfil">
            <TrainerProfile
              trainer={trainer}
              onDone={() => setRevision((v) => v + 1)}
            />
          </TabsContent>
        </Tabs>
      ) : (
        <Message>
          Tu perfil de entrenador todavía no está disponible. Contacta al
          administrador.
        </Message>
      )}
    </Page>
  )
}
