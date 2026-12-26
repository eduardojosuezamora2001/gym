import { useState } from "react"
import { Link, useNavigate } from "react-router-dom"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  CancelCircleIcon,
  CheckmarkCircle02Icon,
} from "@hugeicons/core-free-icons"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@workspace/ui/components/card"
import { ActionForm } from "@/components/shared/action-form"
import { TextField } from "@/components/shared/fields"
import { supabase } from "@/lib/supabase"
import { Message, LoadingList } from "@/components/shared/feedback"
import { useAuth } from "@/components/auth-provider"

const minimumLength = 8

export default function PasswordPage() {
  const auth = useAuth(),
    navigate = useNavigate()
  const [password, setPassword] = useState("")
  const [repeat, setRepeat] = useState("")
  const rules = [
    {
      label: `Al menos ${minimumLength} caracteres`,
      met: password.length >= minimumLength,
    },
    {
      label: "Las contraseñas coinciden",
      met: password.length > 0 && password === repeat,
    },
  ]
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
            submitDisabled={!rules.every((rule) => rule.met)}
            success=""
            onSubmit={async () => {
              const result = await supabase.auth.updateUser({ password })
              if (result.error) throw result.error
              navigate("/login", { replace: true })
            }}
          >
            <TextField
              label="Nueva contraseña"
              name="password"
              type="password"
              autoComplete="new-password"
              value={password}
              onChange={(event) => setPassword(event.target.value)}
              aria-describedby="password-rules"
              minLength={minimumLength}
              required
            />
            <TextField
              label="Repite la contraseña"
              name="repeat"
              type="password"
              autoComplete="new-password"
              value={repeat}
              onChange={(event) => setRepeat(event.target.value)}
              aria-describedby="password-rules"
              minLength={minimumLength}
              required
            />
            <ul
              id="password-rules"
              aria-label="Requisitos de la contraseña"
              aria-live="polite"
              className="flex flex-col gap-2 text-sm font-medium"
            >
              {rules.map(({ label, met }) => (
                <li
                  key={label}
                  data-met={met}
                  className="flex items-center gap-2 text-destructive data-[met=true]:text-success"
                >
                  <HugeiconsIcon
                    icon={met ? CheckmarkCircle02Icon : CancelCircleIcon}
                    className="size-5"
                    aria-hidden="true"
                  />
                  <span className="sr-only">
                    {met ? "Cumplido. " : "Pendiente. "}
                  </span>
                  {label}
                </li>
              ))}
            </ul>
          </ActionForm>
        )}
      </CardContent>
    </Card>
  )
}
