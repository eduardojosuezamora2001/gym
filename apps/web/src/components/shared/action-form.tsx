import { useRef, useState } from "react"
import type { FormEvent, ReactNode } from "react"
import { Button } from "@workspace/ui/components/button"
import { Spinner } from "@workspace/ui/components/spinner"
import { FieldGroup } from "@workspace/ui/components/field"
import { Message } from "./feedback"
import { errorMessage } from "@/lib/format"
export function ActionForm({
  children,
  onSubmit,
  submitLabel = "Guardar",
  success = "Guardado correctamente",
  className,
  resetOnSuccess = false,
  submitDisabled = false,
}: {
  children: ReactNode
  onSubmit: (data: FormData) => Promise<void>
  submitLabel?: string
  success?: string
  className?: string
  resetOnSuccess?: boolean
  submitDisabled?: boolean
}) {
  const [pending, setPending] = useState(false)
  const busy = useRef(false)
  const [notice, setNotice] = useState<{
    message: string
    error: boolean
  } | null>(null)
  async function handle(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (busy.current || submitDisabled) return
    busy.current = true
    const form = event.currentTarget
    setPending(true)
    setNotice(null)
    try {
      await onSubmit(new FormData(form))
      if (resetOnSuccess) form.reset()
      if (success) setNotice({ message: success, error: false })
    } catch (error) {
      setNotice({ message: errorMessage(error), error: true })
    } finally {
      busy.current = false
      setPending(false)
    }
  }
  return (
    <form onSubmit={handle} className={className}>
      <FieldGroup>
        {children}
        {notice ? (
          <Message error={notice.error}>{notice.message}</Message>
        ) : null}
        <Button type="submit" disabled={pending || submitDisabled}>
          {pending ? <Spinner data-icon="inline-start" /> : null}
          {submitLabel}
        </Button>
      </FieldGroup>
    </form>
  )
}
export function formValues(data: FormData) {
  return Object.fromEntries(
    [...data].map(([key, value]) => [key, String(value)])
  )
}
