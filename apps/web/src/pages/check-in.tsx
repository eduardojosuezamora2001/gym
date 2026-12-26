import { useRef, useState } from "react"
import { Link } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@workspace/ui/components/card"
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@workspace/ui/components/input-otp"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"
import { Field, FieldLabel } from "@workspace/ui/components/field"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  CheckmarkCircle02Icon,
  CancelCircleIcon,
} from "@hugeicons/core-free-icons"
import { action } from "@/services/api"
import { Message } from "@/components/shared/feedback"
import type { CheckResult } from "@/types/domain"
import { cn } from "@workspace/ui/lib/utils"
export default function CheckInPage() {
  const [code, setCode] = useState("")
  const [result, setResult] = useState<CheckResult | null>(null)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const busy = useRef(false)
  async function check(value: string) {
    if (busy.current || !/^\d{6}$/.test(value)) return
    busy.current = true
    setLoading(true)
    setResult(null)
    setError("")
    try {
      setResult(await action<CheckResult>("check", { codigo: value }))
    } catch (e) {
      setError(e instanceof Error ? e.message : "Error")
    } finally {
      busy.current = false
      setLoading(false)
    }
  }
  return (
    <Card className="mx-auto w-full max-w-2xl">
      <CardHeader className="text-center">
        <CardTitle className="text-5xl font-bold uppercase">
          Chequeo rápido
        </CardTitle>
        <CardDescription>Digita tu código de 6 dígitos.</CardDescription>
      </CardHeader>
      <CardContent className="items-center gap-6">
        <form
          onSubmit={(e) => {
            e.preventDefault()
            void check(code)
          }}
          className="flex w-full flex-col items-center gap-4"
        >
          <Field className="items-center">
            <FieldLabel className="sr-only" htmlFor="entry-code">
              Código de acceso
            </FieldLabel>
            <InputOTP
              id="entry-code"
              maxLength={6}
              value={code}
              onChange={(v) => {
                setCode(v.replace(/\D/g, ""))
                setResult(null)
              }}
              onComplete={check}
              pattern="[0-9]*"
              disabled={loading}
              autoFocus
            >
              <InputOTPGroup>
                {Array.from({ length: 6 }, (_, i) => (
                  <InputOTPSlot
                    key={i}
                    index={i}
                    className="h-14 w-10 text-2xl sm:w-14"
                  />
                ))}
              </InputOTPGroup>
            </InputOTP>
          </Field>
          <div className="flex gap-2">
            <Button disabled={code.length !== 6 || loading}>
              {loading ? <Spinner data-icon="inline-start" /> : null}Verificar
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                setCode("")
                setResult(null)
                setError("")
              }}
              disabled={loading}
            >
              Limpiar
            </Button>
          </div>
        </form>
        {error ? <Message error>{error}</Message> : null}
        {result ? (
          <div
            role="status"
            className={cn(
              "flex w-full flex-col items-center gap-3 rounded-xl border p-8 text-center",
              result.permitida ? "entry-allowed" : "entry-denied"
            )}
          >
            <HugeiconsIcon
              icon={result.permitida ? CheckmarkCircle02Icon : CancelCircleIcon}
              className="size-14"
            />
            <p className="font-heading text-4xl font-bold uppercase md:text-5xl">
              {result.permitida ? "Puede pasar" : "Entrada denegada"}
            </p>
            <p className="text-xl font-semibold">{result.nombre}</p>
            <p>{result.motivo}</p>
          </div>
        ) : null}
        <Button
          variant="ghost"
          render={<Link to="/entrada" />}
          nativeButton={false}
        >
          Volver a control de entrada
        </Button>
      </CardContent>
    </Card>
  )
}
