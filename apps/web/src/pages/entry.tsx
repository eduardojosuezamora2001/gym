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
import { crc, formatDate, paymentOptions, statusOptions } from "@/lib/format"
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
  onToggle,
}: {
  member: Member
  selected: boolean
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
          Vence: {formatDate(member.vence)}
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
          variant={selected ? "secondary" : "default"}
          onClick={onToggle}
        >
          {selected ? "Quitar" : "Agregar al cobro"}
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
  const [payer, setPayer] = useState("")
  const [planId, setPlanId] = useState("")
  const [method, setMethod] = useState("efectivo")
  const [requestId, setRequestId] = useState(() => crypto.randomUUID())
  const plans = useRequest(
    (signal) => getPage<Plan>("planes", { activo: "true" }, 0, 100, signal),
    "active-plans"
  )
  const plan = plans.data?.items.find((p) => p.id === planId)
  function toggle(member: Member) {
    setSelected((previous) =>
      previous.some((p) => p.id === member.id)
        ? previous.filter((p) => p.id !== member.id)
        : [...previous, member]
    )
    setRequestId(crypto.randomUUID())
    if (!payer) setPayer(member.id)
    else if (payer === member.id) setPayer("")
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
              El pago se activa al confirmar su recepción.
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
              success="Pago registrado y membresía activada."
              onSubmit={async () => {
                if (!plan) throw new Error("Selecciona un plan")
                if (selected.length !== plan.cantidad_personas)
                  throw new Error(
                    `Selecciona ${plan.cantidad_personas} persona(s)`
                  )
                if (!selected.some((m) => m.id === payer))
                  throw new Error("Selecciona quién realiza el pago")
                await action("charge", {
                  plan_id: plan.id,
                  miembros: selected.map((m) => m.id),
                  pagador_id: payer,
                  metodo: method,
                  request_id: requestId,
                })
                setSelected([])
                setPayer("")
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
                onChange={(e) => {
                  setPlanId(e.target.value)
                  setRequestId(crypto.randomUUID())
                }}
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
              <SelectField
                label="Persona que paga"
                value={payer}
                onChange={(e) => {
                  setPayer(e.target.value)
                  setRequestId(crypto.randomUUID())
                }}
                options={[
                  { value: "", label: "Seleccionar pagador" },
                  ...selected.map((p) => ({
                    value: p.id,
                    label: p.nombre_completo ?? p.nombre,
                  })),
                ]}
                required
              />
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
                    {selected.length}/{plan.cantidad_personas} personas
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
