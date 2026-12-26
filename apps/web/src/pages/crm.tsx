import { Link } from "react-router-dom"
import { Button } from "@workspace/ui/components/button"
import {
  Tabs,
  TabsList,
  TabsTrigger,
  TabsContent,
} from "@workspace/ui/components/tabs"
import { Page } from "@/components/layout/page"
import { useAuth } from "@/components/auth-provider"
import { ClientList } from "@/components/features/crm/client-list"
import { PlansAdmin } from "@/components/features/crm/plans-admin"
import { AccountsAdmin } from "@/components/features/crm/accounts-admin"
import { ScheduleAdmin } from "@/components/features/crm/schedule-admin"
import { ClosuresAdmin } from "@/components/features/crm/closures-admin"

export default function CrmPage() {
  const admin = useAuth().info?.account.rol === "administrador"
  return (
    <Page
      title="CRM Force Gym"
      description="Gestión de miembros y operación del gimnasio."
      actions={
        <Button render={<Link to="/entrada" />} nativeButton={false}>
          Registrar / cobrar
        </Button>
      }
    >
      {admin ? (
        <Tabs defaultValue="clientes">
          <TabsList className="h-auto flex-wrap">
            <TabsTrigger value="clientes">Clientes</TabsTrigger>
            <TabsTrigger value="planes">Planes y promociones</TabsTrigger>
            <TabsTrigger value="cuentas">Cuentas y roles</TabsTrigger>
            <TabsTrigger value="horario">Horario</TabsTrigger>
            <TabsTrigger value="cierres">Cierre del gimnasio</TabsTrigger>
          </TabsList>
          <TabsContent value="clientes">
            <ClientList />
          </TabsContent>
          <TabsContent value="planes">
            <PlansAdmin />
          </TabsContent>
          <TabsContent value="cuentas">
            <AccountsAdmin />
          </TabsContent>
          <TabsContent value="horario">
            <ScheduleAdmin />
          </TabsContent>
          <TabsContent value="cierres">
            <ClosuresAdmin />
          </TabsContent>
        </Tabs>
      ) : (
        <ClientList />
      )}
    </Page>
  )
}
