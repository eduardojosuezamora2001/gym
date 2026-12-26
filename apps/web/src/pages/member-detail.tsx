import { useState } from "react"
import { Link, useParams } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { Page } from "@/components/layout/page"
import { FilterLayout } from "@/components/shared/filter-layout"
import { ActionForm, formValues } from "@/components/shared/action-form"
import { TextAreaField, TextField } from "@/components/shared/fields"
import { FormDialog } from "@/components/shared/form-dialog"
import { Message, LoadingList, StatusBadge } from "@/components/shared/feedback"
import {
  MembershipHistory,
  PaymentHistory,
  EntryHistory,
  FreezeHistory,
} from "@/components/shared/history"
import { useRequest } from "@/hooks/use-request"
import { action, getPage } from "@/services/api"
import { formatDate, formatDateTime } from "@/lib/format"
import type { Member, Note, Freeze } from "@/types/domain"
function FreezeControl({
  membershipId,
  revision,
  onDone,
}: {
  membershipId: string
  revision: number
  onDone: () => void
}) {
  const freezes = useRequest(
    (signal) =>
      getPage<Freeze>(
        "congelamientos",
        { membresia_id: membershipId },
        0,
        100,
        signal
      ),
    `${membershipId}-${revision}`
  )
  const frozen = freezes.data?.items.some((f) => f.hasta === null)
  return (
    <Card>
      <CardHeader>
        <CardTitle>Congelamiento del plan</CardTitle>
        <CardDescription>
          Se aplica a todas las personas de la membresía compartida.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {freezes.loading ? (
          <LoadingList />
        ) : freezes.error ? (
          <Message error>{freezes.error}</Message>
        ) : (
          <ActionForm
            key={String(frozen)}
            submitLabel={frozen ? "Descongelar plan" : "Congelar plan"}
            onSubmit={async (data) => {
              await action("freeze", {
                membresia_id: membershipId,
                congelar: !frozen,
                motivo: String(data.get("motivo") ?? ""),
              })
              onDone()
            }}
          >
            {!frozen ? (
              <TextAreaField
                label="Motivo del congelamiento"
                name="motivo"
                required
              />
            ) : (
              <p>El plan tiene un congelamiento individual activo.</p>
            )}
          </ActionForm>
        )}
      </CardContent>
    </Card>
  )
}
export default function MemberDetailPage() {
  const { id } = useParams()
  const [revision, setRevision] = useState(0)
  const [inviteNotice, setInviteNotice] = useState<{
    error: boolean
    text: string
  } | null>(null)
  const [editing, setEditing] = useState(false)
  const record = useRequest(
    (signal) => getPage<Member>("miembros", { id: id ?? "" }, 0, 1, signal),
    `${id}-${revision}`
  )
  const member = record.data?.items[0]
  if (record.loading) return <LoadingList />
  if (record.error || !member)
    return <Message error>{record.error ?? "Miembro no encontrado"}</Message>
  const phone = member.telefono.replace(/\D/g, "")
  const whatsapp = phone.length === 8 ? `506${phone}` : phone
  return (
    <Page
      title={member.nombre_completo}
      description={`Código de acceso ${member.codigo}`}
      actions={
        <>
          <Button
            variant="outline"
            render={<Link to="/crm" />}
            nativeButton={false}
          >
            Volver al CRM
          </Button>
          <Button onClick={() => setEditing(true)}>Editar datos</Button>
        </>
      }
    >
      <FormDialog
        open={editing}
        title="Datos del miembro"
        onClose={() => setEditing(false)}
      >
        <ActionForm
          success=""
          onSubmit={async (data) => {
            await action("updateMember", {
              id: member.id,
              ...formValues(data),
              correo: member.auth_id
                ? member.correo
                : String(data.get("correo") ?? ""),
            })
            setEditing(false)
            setRevision((v) => v + 1)
          }}
        >
          <TextField
            label="Nombre"
            name="nombre"
            defaultValue={member.nombre}
            required
          />
          <TextField
            label="Primer apellido"
            name="apellido1"
            defaultValue={member.apellido1}
            required
          />
          <TextField
            label="Segundo apellido"
            name="apellido2"
            defaultValue={member.apellido2}
            required
          />
          <TextField
            label="Teléfono"
            name="telefono"
            type="tel"
            defaultValue={member.telefono}
            required
          />
          <TextField
            label="Correo"
            name="correo"
            type="email"
            defaultValue={member.correo ?? ""}
            disabled={!!member.auth_id}
          />
        </ActionForm>
      </FormDialog>
      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Datos del miembro</CardTitle>
            <CardDescription>
              {member.auth_id
                ? "Cuenta web vinculada"
                : "Sin cuenta web vinculada"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <p>Teléfono: {member.telefono}</p>
            <p>Correo: {member.correo ?? "Sin correo"}</p>
            <div className="flex flex-wrap gap-2">
              <Button
                variant="outline"
                render={
                  <a
                    href={`https://wa.me/${whatsapp}`}
                    target="_blank"
                    rel="noreferrer"
                  />
                }
                nativeButton={false}
              >
                WhatsApp
              </Button>
              {member.correo ? (
                <Button
                  variant="outline"
                  render={<a href={`mailto:${member.correo}`} />}
                  nativeButton={false}
                >
                  Correo
                </Button>
              ) : null}
            </div>
            {member.correo ? (
              <Button
                variant="secondary"
                onClick={async () => {
                  try {
                    await action("inviteMember", { miembro_id: member.id })
                    setInviteNotice({
                      error: false,
                      text: "Enlace enviado al correo registrado.",
                    })
                    setRevision((v) => v + 1)
                  } catch (e) {
                    setInviteNotice({
                      error: true,
                      text: e instanceof Error ? e.message : "Error",
                    })
                  }
                }}
              >
                Reenviar enlace de contraseña
              </Button>
            ) : null}
            {inviteNotice ? (
              <Message error={inviteNotice.error}>{inviteNotice.text}</Message>
            ) : null}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle>Membresía vigente</CardTitle>
            <CardDescription>
              {member.plan_titulo ?? "Sin plan"}
            </CardDescription>
          </CardHeader>
          <CardContent>
            <StatusBadge status={member.estado} />
            {member.estado === "pendiente" ? (
              <p>El plan está en espera hasta el {formatDate(member.inicio)}.</p>
            ) : null}
            <p>Vencimiento: {formatDate(member.vence)}</p>
            <p>Días restantes: {member.dias_restantes ?? "—"}</p>
            <Button render={<Link to="/entrada" />} nativeButton={false}>
              Renovar plan
            </Button>
          </CardContent>
        </Card>
      </div>
      {member.membresia_id &&
      ["activa", "por_vencer", "congelada"].includes(member.estado) ? (
        <FreezeControl
          membershipId={member.membresia_id}
          revision={revision}
          onDone={() => setRevision((v) => v + 1)}
        />
      ) : null}
      {member.membresia_id ? (
        <FreezeHistory membershipId={member.membresia_id} revision={revision} />
      ) : null}
      <Card>
        <CardHeader>
          <CardTitle>Nota de seguimiento</CardTitle>
        </CardHeader>
        <CardContent>
          <ActionForm
            submitLabel="Guardar nota"
            onSubmit={async (data) => {
              await action("note", {
                miembro_id: member.id,
                ...formValues(data),
              })
              setRevision((v) => v + 1)
            }}
          >
            <TextAreaField
              label="Nota"
              name="texto"
              required
              maxLength={4000}
            />
          </ActionForm>
        </CardContent>
      </Card>
      <FilterLayout<Note & { autor_nombre?: string }>
        title="Notas de seguimiento"
        resource="notas"
        fixedFilters={{ miembro_id: member.id }}
        revision={revision}
        filters={[{ key: "q", label: "Buscar nota", type: "search" }]}
        getKey={(n) => n.id}
        renderItem={(n) => (
          <div className="rounded-lg border border-border p-3">
            <p className="whitespace-pre-wrap">{n.texto}</p>
            <p className="mt-2 text-xs text-muted-foreground">
              {formatDateTime(n.created_at)} · {n.autor_nombre ?? "Personal"}
            </p>
          </div>
        )}
      />
      <MembershipHistory memberId={member.id} revision={revision} />
      <PaymentHistory memberId={member.id} revision={revision} />
      <EntryHistory memberId={member.id} revision={revision} />
    </Page>
  )
}
