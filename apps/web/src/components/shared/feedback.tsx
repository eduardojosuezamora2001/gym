import type { ReactNode } from "react"
import {
  Alert,
  AlertTitle,
  AlertDescription,
} from "@workspace/ui/components/alert"
import {
  Empty,
  EmptyHeader,
  EmptyTitle,
  EmptyDescription,
} from "@workspace/ui/components/empty"
import { Skeleton } from "@workspace/ui/components/skeleton"
import { Badge } from "@workspace/ui/components/badge"
import { statusLabels } from "@/lib/format"
import type { MembershipStatus } from "@/types/domain"
export function Message({
  children,
  error = false,
}: {
  children: ReactNode
  error?: boolean
}) {
  return (
    <Alert variant={error ? "destructive" : "default"}>
      {error ? <AlertTitle>No se completó la operación</AlertTitle> : null}
      <AlertDescription>{children}</AlertDescription>
    </Alert>
  )
}
export function NoData({
  title = "Sin resultados",
  description = "No hay registros que coincidan con la búsqueda.",
}: {
  title?: string
  description?: string
}) {
  return (
    <Empty>
      <EmptyHeader>
        <EmptyTitle>{title}</EmptyTitle>
        <EmptyDescription>{description}</EmptyDescription>
      </EmptyHeader>
    </Empty>
  )
}
export function LoadingList() {
  return (
    <div className="grid gap-3 py-3">
      {[1, 2, 3].map((i) => (
        <Skeleton key={i} className="h-20 w-full rounded-lg" />
      ))}
    </div>
  )
}
export function StatusBadge({ status }: { status: MembershipStatus }) {
  return (
    <Badge
      variant={
        status === "vencida"
          ? "destructive"
          : status === "activa"
            ? "secondary"
            : "outline"
      }
      data-status={status}
    >
      {statusLabels[status]}
    </Badge>
  )
}
