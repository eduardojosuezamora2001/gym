import { useState } from "react"
import { Link } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { Page } from "@/components/layout/page"
import { TextField, SelectField } from "@/components/shared/fields"
import { ActionForm, formValues } from "@/components/shared/action-form"
import { FilterLayout } from "@/components/shared/filter-layout"
import { Message, StatusBadge, LoadingList } from "@/components/shared/feedback"
import { action, getPage } from "@/services/api"
import { useRequest } from "@/hooks/use-request"
import type { Member, Plan } from "@/types/domain"
import {
  crc,
  formatDate,
  paymentOptions,
  statusOptions,
  today,
} from "@/lib/format"
const searchFilters = [
  {
    key: "q",
    label: "Buscar persona",
    type: "search" as const,
    placeholder: "Nombre, correo o código",
  },
  {
    key: "estado",
    label: "Membresía",
    type: "select" as const,
    options: statusOptions,
  },
]
function MemberRow({
  member,
  selected,
  canAdd,
  onToggle,
}: {
  member: Member
  selected: boolean
  canAdd: boolean
  onToggle: () => void
}) {
  const [result, setResult] = useState("")
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
      <div>
        <p className="font-semibold">{member.nombre_completo}</p>
        <p className="text-sm text-muted-foreground">
          {member.codigo} · {member.correo ?? member.telefono}
        </p>
        <p className="text-sm text-muted-foreground">
          {member.estado === "pendiente"
            ? `Inicio previsto: ${formatDate(member.inicio)}`
            : `Vence: ${formatDate(member.vence)}`}
        </p>
        {result ? <p className="text-xs">{result}</p> : null}
      </div>
      <div className="flex flex-wrap items-center gap-2">
        <StatusBadge status={member.estado} />
        <Button
          size="sm"
          variant="outline"
          onClick={async () => {
            try {
              const r = await action<{ permitida: boolean; motivo: string }>(
                "check",
                { codigo: member.codigo }
              )
              setResult(r.motivo)
            } catch (e) {
              setResult(e instanceof Error ? e.message : "Error")
            }
          }}
        >
          Verificar entrada
        </Button>
        <Button
          size="sm"
          variant={selected ? "secondary" : "success"}
          disabled={!selected && !canAdd}
          onClick={onToggle}
        >
          {selected ? "Quitar" : "Agregar al plan"}
        </Button>
      </div>
    </div>
  )
}
export default function EntryPage() {
  const [revision, setRevision] = useState(0)
  const [registered, setRegistered] = useState<{
    member: Member
    invitationError: string | null
  } | null>(null)
  const [selected, setSelected] = useState<Member[]>([])
  const [receipt, setReceipt] = useState("")
  const [planId, setPlanId] = useState("")
  const [method, setMethod] = useState("efectivo")
  const [requestId, setRequestId] = useState(() => crypto.randomUUID())
  const plans = useRequest(
    (signal) => getPage<Plan>("planes", { activo: "true" }, 0, 100, signal),
    "active-plans"
  )
  const plan = plans.data?.items.find((p) => p.id === planId)
  const capacity = plan?.cantidad_personas ?? 0
  const canAdd = selected.length < capacity
  const memberIds = selected.map((member) => member.id)
  const preview = useRequest(
    (signal) =>
      memberIds.length
        ? action<string>("renewalStart", { miembros: memberIds }, signal)
        : Promise.resolve(null),
    memberIds.join(",")
  )
  const start = preview.data
  const shared = capacity > 1

  function changePlan(id: string) {
    const limit =
      plans.data?.items.find((p) => p.id === id)?.cantidad_personas ?? 0
    setPlanId(id)
    setSelected((members) =>
      members.length > limit ? members.slice(0, limit) : members
    )
    setReceipt("")
    setRequestId(crypto.randomUUID())
  }

  function toggle(member: Member) {
    setSelected((previous) =>
      previous.some((p) => p.id === member.id)
        ? previous.filter((p) => p.id !== member.id)
        : previous.length < capacity
          ? [...previous, member]
          : previous
    )
    setRequestId(crypto.randomUUID())
    setReceipt("")
  }
  return (
    <Page
      title="Control de entrada"
      description="Busca personas, registra miembros y confirma pagos."
      actions={
        <Button render={<Link to="/chequeo" />} nativeButton={false}>
          Chequeo rápido
        </Button>
      }
    >
      <div className="grid items-start gap-5 lg:grid-cols-[1.2fr_1fr]">
        <FilterLayout<Member>
          title="Buscar persona"
          resource="miembros"
          filters={searchFilters}
          revision={revision}
          getKey={(m) => m.id}
          renderItem={(m) => (
            <MemberRow
              member={m}
              selected={selected.some((p) => p.id === m.id)}
              canAdd={canAdd}
              onToggle={() => toggle(m)}
            />
          )}
        />
        <Card>
          <CardHeader>
            <CardTitle className="text-2xl font-bold uppercase">
              Renovar plan
            </CardTitle>
            <CardDescription>
              {!plan
                ? "Elige un plan para agregar personas."
                : canAdd
                  ? "Agrega las personas que usarán el plan."
                  : "Cupo completo. Para cambiar a alguien, quítalo primero."}
            </CardDescription>
          </CardHeader>
          <CardContent>
            {plans.loading ? (
              <LoadingList />
            ) : plans.error ? (
              <Message error>{plans.error}</Message>
            ) : null}
            <ActionForm
              submitLabel="Confirmar pago recibido"
              success=""
              submitDisabled={!start || selected.length !== capacity}
              onSubmit={async () => {
                if (!plan) throw new Error("Selecciona un plan")
                if (selected.length !== plan.cantidad_personas)
                  throw new Error(
                    `Selecciona ${plan.cantidad_personas} persona(s)`
                  )
                if (!start) throw new Error("Espera a que se calcule el inicio")
                const confirmed = await action<string>("charge", {
                  plan_id: plan.id,
                  miembros: memberIds,
                  inicio: start,
                  metodo: method,
                  request_id: requestId,
                })
                setSelected([])
                setReceipt(
                  confirmed > today()
                    ? `Pago registrado. El plan queda en espera hasta el ${formatDate(confirmed)}.`
                    : "Pago registrado. El plan comienza hoy."
                )
                setRequestId(crypto.randomUUID())
                setRevision((v) => v + 1)
              }}
            >
              <SelectField
                label="Plan"
                options={[
                  { value: "", label: "Seleccionar plan" },
                  ...(plans.data?.items ?? []).map((p) => ({
                    value: p.id,
                    label: `${p.titulo} · ${crc(p.precio)} (${p.cantidad_personas})`,
                  })),
                ]}
                value={planId}
                onChange={(e) => changePlan(e.target.value)}
                required
              />
              <div className="flex flex-wrap gap-2">
                {selected.map((member) => (
                  <Badge key={member.id} variant="outline">
                    {member.nombre_completo ?? member.nombre}
                    <Button
                      size="xs"
                      variant="ghost"
                      type="button"
                      onClick={() => toggle(member)}
                      aria-label={`Quitar ${member.nombre}`}
                    >
                      ×
                    </Button>
                  </Badge>
                ))}
              </div>
              {receipt ? <Message>{receipt}</Message> : null}
              {preview.error ? <Message error>{preview.error}</Message> : null}
              {selected.length > 0 && preview.loading ? (
                <p>Calculando fecha de inicio…</p>
              ) : null}
              {start && start > today() ? (
                <Message>
                  <strong>Inicio previsto el {formatDate(start)}</strong>
                  <p>
                    {shared
                      ? "El plan compartido se activará para todos al vencer la última membresía vigente. Quien no tenga un plan activo deberá esperar hasta esa fecha para ingresar."
                      : "El nuevo plan se activará cuando venza la membresía actual."}
                  </p>
                  <p>
                    Los días del nuevo plan se cuentan a partir de su
                    activación.
                  </p>
                </Message>
              ) : null}
              <SelectField
                label="Método de pago"
                options={paymentOptions}
                value={method}
                onChange={(e) => {
                  setMethod(e.target.value)
                  setRequestId(crypto.randomUUID())
                }}
              />
              {plan ? (
                <div className="flex items-center justify-between gap-3 rounded-lg bg-muted p-3">
                  <span>
                    {selected.length}/{capacity}{" "}
                    {capacity === 1 ? "persona" : "personas"}
                  </span>
                  <strong className="font-heading text-3xl">
                    {crc(plan.precio)}
                  </strong>
                </div>
              ) : null}
            </ActionForm>
          </CardContent>
        </Card>
      </div>
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold uppercase">
            Registrar persona
          </CardTitle>
          <CardDescription>
            El correo es opcional. El código de acceso se genera al instante.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ActionForm
            submitLabel="Registrar y generar código"
            success=""
            resetOnSuccess
            onSubmit={async (data) => {
              const result = await action<{
                member: Member
                invitationError: string | null
              }>("register", formValues(data))
              setRegistered(result)
              setRevision((v) => v + 1)
            }}
          >
            <div className="grid gap-4 md:grid-cols-3">
              <TextField label="Nombre" name="nombre" required />
              <TextField label="Primer apellido" name="apellido1" required />
              <TextField label="Segundo apellido" name="apellido2" required />
              <TextField label="Teléfono" type="tel" name="telefono" required />
              <TextField
                label="Correo electrónico (opcional)"
                type="email"
                name="correo"
              />
            </div>
          </ActionForm>
          {registered ? (
            <Message>
              Registro creado para {registered.member.nombre}. Código:{" "}
              <strong className="font-heading text-3xl tabular-nums">
                {registered.member.codigo}
              </strong>
              {registered.invitationError ? (
                <p>
                  La invitación quedó pendiente. {registered.invitationError}
                </p>
              ) : null}
            </Message>
          ) : null}
        </CardContent>
      </Card>
    </Page>
  )
}
