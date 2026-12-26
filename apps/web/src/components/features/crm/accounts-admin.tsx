import { useState } from "react"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import { FieldGroup } from "@workspace/ui/components/field"
import { FilterLayout } from "@/components/shared/filter-layout"
import { ActionForm, formValues } from "@/components/shared/action-form"
import { TextField, SelectField, SwitchField } from "@/components/shared/fields"
import { FormDialog } from "@/components/shared/form-dialog"
import { action } from "@/services/api"
import { booleanOptions, roleOptions } from "@/lib/format"
import type { Account, Role } from "@/types/domain"
import { useAuth } from "@/components/auth-provider"

function AccountEditor({
  account,
  onDone,
}: {
  account: Account
  onDone: () => void
}) {
  const [active, setActive] = useState(account.activo)
  const [role, setRole] = useState<Role>(account.rol)
  return (
    <ActionForm
      submitLabel="Guardar cuenta"
      onSubmit={async () => {
        await action("changeRole", {
          id: account.id,
          rol: role,
          activo: active,
        })
        onDone()
      }}
    >
      <SelectField
        label="Rol"
        options={roleOptions}
        value={role}
        onChange={(e) => setRole(e.target.value as Role)}
      />
      <SwitchField
        label="Cuenta activa"
        checked={active}
        onCheckedChange={setActive}
      />
    </ActionForm>
  )
}
export function AccountsAdmin() {
  const { info, refresh } = useAuth()
  const [revision, setRevision] = useState(0)
  const [edit, setEdit] = useState<Account | null>(null)
  return (
    <div className="flex flex-col gap-5">
      <Card>
        <CardHeader>
          <CardTitle>Invitar una cuenta de personal</CardTitle>
          <CardDescription>
            El usuario recibe un enlace para crear la contraseña.
          </CardDescription>
        </CardHeader>
        <CardContent>
          <ActionForm
            submitLabel="Enviar invitación"
            success="Invitación enviada."
            onSubmit={async (data) => {
              await action("inviteStaff", formValues(data))
              setRevision((v) => v + 1)
            }}
          >
            <FieldGroup className="grid gap-3 sm:grid-cols-3">
              <TextField label="Nombre" name="nombre" required />
              <TextField label="Correo" name="correo" type="email" required />
              <SelectField
                label="Rol"
                name="rol"
                options={roleOptions.filter((r) => r.value !== "miembro")}
              />
            </FieldGroup>
          </ActionForm>
        </CardContent>
      </Card>
      <FilterLayout<Account>
        title="Cuentas y roles"
        description="Debe quedar al menos un administrador activo."
        resource="cuentas"
        revision={revision}
        filters={[
          { key: "q", label: "Nombre", type: "search" },
          { key: "rol", label: "Rol", type: "select", options: roleOptions },
          {
            key: "activo",
            label: "Activo",
            type: "select",
            options: booleanOptions,
          },
        ]}
        getKey={(a) => a.id}
        renderItem={(a) => (
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-lg border border-border p-3">
            <div>
              <p className="font-semibold">{a.nombre}</p>
              <p className="text-sm text-muted-foreground">{a.correo}</p>
            </div>
            <div className="flex items-center gap-2">
              <Badge variant="outline">{a.rol}</Badge>
              <Badge variant={a.activo ? "secondary" : "destructive"}>
                {a.activo ? "Activa" : "Inactiva"}
              </Badge>
              <Button variant="outline" size="sm" onClick={() => setEdit(a)}>
                Editar rol
              </Button>
            </div>
          </div>
        )}
      />
      <FormDialog
        title={`Cuenta de ${edit?.nombre ?? ""}`}
        open={!!edit}
        onClose={() => setEdit(null)}
      >
        {edit ? (
          <AccountEditor
            key={edit.id}
            account={edit}
            onDone={() => {
              if (edit.id === info?.account.id) refresh()
              setEdit(null)
              setRevision((v) => v + 1)
            }}
          />
        ) : null}
      </FormDialog>
    </div>
  )
}
