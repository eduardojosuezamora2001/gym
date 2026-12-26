import { Link, useNavigate } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@workspace/ui/components/card"
import { ActionForm, formValues } from "@/components/shared/action-form"
import { TextField } from "@/components/shared/fields"
import { supabase } from "@/lib/supabase"
import { Message, LoadingList } from "@/components/shared/feedback"
import { useAuth } from "@/components/auth-provider"

export default function PasswordPage() {
  const auth = useAuth(),
    navigate = useNavigate()
  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-3xl font-bold uppercase">
          <h1>Crea tu contraseña</h1>
        </CardTitle>
        <CardDescription>
          Llegaste desde el enlace enviado a tu correo.
        </CardDescription>
      </CardHeader>
      <CardContent>
        {auth.loading ? (
          <LoadingList />
        ) : !auth.session ? (
          <Message error>
            El enlace no es válido o expiró.{" "}
            <Link className="underline" to="/recuperar">
              Solicita otro enlace.
            </Link>
          </Message>
        ) : (
          <ActionForm
            submitLabel="Guardar contraseña"
            success=""
            onSubmit={async (data) => {
              const values = formValues(data)
              if (values.password !== values.repeat)
                throw new Error("Las contraseñas no coinciden")
              const result = await supabase.auth.updateUser({
                password: values.password,
              })
              if (result.error) throw result.error
              navigate("/login", { replace: true })
            }}
          >
            <TextField
              label="Nueva contraseña"
              name="password"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
            <TextField
              label="Repite la contraseña"
              name="repeat"
              type="password"
              autoComplete="new-password"
              minLength={8}
              required
            />
          </ActionForm>
        )}
      </CardContent>
    </Card>
  )
}
