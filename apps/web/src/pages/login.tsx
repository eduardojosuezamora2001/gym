import { Navigate, Link, useLocation } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@workspace/ui/components/card"
import { ActionForm, formValues } from "@/components/shared/action-form"
import { TextField } from "@/components/shared/fields"
import { supabase } from "@/lib/supabase"
import { Message, LoadingList } from "@/components/shared/feedback"
import { useAuth } from "@/components/auth-provider"
import { roleHome } from "@/routes/protected"

export default function LoginPage() {
  const { info, error, loading, session } = useAuth()
  const location = useLocation()
  const from = location.state?.from
  if (info)
    return (
      <Navigate
        to={
          typeof from === "string" &&
          from.startsWith("/") &&
          !from.startsWith("//")
            ? from
            : roleHome(info.account.rol)
        }
        replace
      />
    )
  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-3xl font-bold uppercase">
          <h1>Iniciar sesión</h1>
        </CardTitle>
        <CardDescription>Accede a tu cuenta de Force Gym.</CardDescription>
      </CardHeader>
      <CardContent>
        {session && loading ? <LoadingList /> : null}
        {error ? <Message error>{error}</Message> : null}
        <ActionForm
          submitLabel="Entrar"
          success=""
          onSubmit={async (data) => {
            const { correo, contrasena } = formValues(data)
            const result = await supabase.auth.signInWithPassword({
              email: correo,
              password: contrasena,
            })
            if (result.error) throw result.error
          }}
        >
          <TextField
            label="Correo electrónico"
            type="email"
            name="correo"
            autoComplete="email"
            required
          />
          <TextField
            label="Contraseña"
            type="password"
            name="contrasena"
            autoComplete="current-password"
            required
          />
        </ActionForm>
      </CardContent>
      <CardFooter>
        <Link
          className="text-sm font-semibold text-primary hover:underline"
          to="/recuperar"
        >
          ¿Olvidaste tu contraseña?
        </Link>
      </CardFooter>
    </Card>
  )
}
