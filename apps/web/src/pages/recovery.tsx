import { Link } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@workspace/ui/components/card"
import { ActionForm } from "@/components/shared/action-form"
import { TextField } from "@/components/shared/fields"
import { supabase } from "@/lib/supabase"

export default function RecoveryPage() {
  return (
    <Card className="mx-auto w-full max-w-md">
      <CardHeader>
        <CardTitle className="text-3xl font-bold uppercase">
          <h1>Recuperar contraseña</h1>
        </CardTitle>
        <CardDescription>
          Te enviaremos un enlace para restablecer tu contraseña.
        </CardDescription>
      </CardHeader>
      <CardContent>
        <ActionForm
          submitLabel="Enviar enlace"
          success="Si el correo está registrado, recibirás un enlace."
          onSubmit={async (data) => {
            const result = await supabase.auth.resetPasswordForEmail(
              String(data.get("correo")),
              { redirectTo: `${window.location.origin}/crear-contrasena` }
            )
            if (result.error) throw result.error
          }}
        >
          <TextField label="Correo" name="correo" type="email" required />
        </ActionForm>
      </CardContent>
      <CardFooter>
        <Link className="text-primary" to="/login">
          Volver a iniciar sesión
        </Link>
      </CardFooter>
    </Card>
  )
}
