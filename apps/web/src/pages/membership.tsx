import { Link } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { Page } from "@/components/layout/page"
import { useAuth } from "@/components/auth-provider"
import {
  LoadingList,
  Message,
  NoData,
  StatusBadge,
} from "@/components/shared/feedback"
import { useRequest } from "@/hooks/use-request"
import { getPage } from "@/services/api"
import { formatDate } from "@/lib/format"
import type { Membership } from "@/types/domain"
import {
  MembershipHistory,
  PaymentHistory,
  EntryHistory,
} from "@/components/shared/history"
export default function MembershipPage() {
  const member = useAuth().info?.member
  return (
    <Page
      title="Mi membresía"
      actions={
        <Button
          variant="outline"
          render={<Link to="/perfil" />}
          nativeButton={false}
        >
          Mi perfil
        </Button>
      }
    >
      {member ? (
        <MembershipContent memberId={member.id} code={member.codigo} />
      ) : (
        <Message>
          Contacta al personal para vincular tu registro del gimnasio a esta
          cuenta.
        </Message>
      )}
    </Page>
  )
}
function MembershipContent({
  memberId,
  code,
}: {
  memberId: string
  code: string
}) {
  const { data, error, loading } = useRequest(async (signal) => {
    const [active, latest] = await Promise.all([
      getPage<Membership>(
        "membresias",
        { miembro_id: memberId, vigente: "true" },
        0,
        1,
        signal
      ),
      getPage<Membership>("membresias", { miembro_id: memberId }, 0, 1, signal),
    ])
    return active.items[0] ?? latest.items[0] ?? null
  }, memberId)
  const membership = data
  return (
    <>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold uppercase">
            Tu código de acceso
          </CardTitle>
          <CardDescription>Digítalo al ingresar al gimnasio.</CardDescription>
        </CardHeader>
        <CardContent>
          <p className="font-heading text-6xl font-bold tracking-widest text-primary tabular-nums">
            {code.slice(0, 3)} {code.slice(3)}
          </p>
        </CardContent>
      </Card>
      {loading ? (
        <LoadingList />
      ) : error ? (
        <Message error>{error}</Message>
      ) : membership ? (
        <div className="grid gap-4 sm:grid-cols-3">
          <Card>
            <CardHeader>
              <CardDescription>Estado</CardDescription>
              <CardTitle className="text-xl">
                {membership.plan_titulo}
              </CardTitle>
            </CardHeader>
            <CardContent>
              <StatusBadge status={membership.estado} />
              {membership.estado === "pendiente" ? (
                <p>
                  Tu plan se activará el {formatDate(membership.inicio)}. Hasta
                  entonces, este plan no permite la entrada.
                </p>
              ) : null}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Vence el</CardDescription>
              <CardTitle className="text-3xl font-bold">
                {formatDate(membership.vence)}
              </CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader>
              <CardDescription>Días restantes</CardDescription>
              <CardTitle className="text-4xl font-bold">
                {membership.dias_restantes}
              </CardTitle>
            </CardHeader>
          </Card>
        </div>
      ) : (
        <NoData
          title="Sin membresía"
          description="Acércate al gimnasio para activar un plan."
        />
      )}
      <Message>
        Renueva en el gimnasio con efectivo, SINPE Móvil o tarjeta.
      </Message>
      <MembershipHistory memberId={memberId} />
      <PaymentHistory memberId={memberId} />
      <EntryHistory memberId={memberId} />
    </>
  )
}
