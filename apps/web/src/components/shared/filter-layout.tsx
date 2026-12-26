import { useEffect, useState, useRef } from "react"
import type { ReactNode } from "react"
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  CardDescription,
} from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { FieldGroup } from "@workspace/ui/components/field"
import { ScrollArea } from "@workspace/ui/components/scroll-area"
import { Spinner } from "@workspace/ui/components/spinner"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@workspace/ui/components/table"
import { TextField, SelectField } from "./fields"
import type { Option } from "./fields"
import { Message, NoData, LoadingList } from "./feedback"
import { errorMessage } from "@/lib/format"
import { getPage } from "@/services/api"
import type { PageResult } from "@/types/domain"

export type FilterDefinition = {
  key: string
  label: string
  placeholder?: string
} & (
  | { type: "search" | "text" | "date" | "number" }
  | { type: "select"; options: readonly Option[] }
)
export type ListLoader<T> = (
  filters: Record<string, string>,
  offset: number,
  limit: number,
  signal: AbortSignal
) => Promise<PageResult<T>>
export type DataColumn<T> = {
  key: string
  header: string
  cell: (item: T) => ReactNode
  className?: string
}
type Props<T> = {
  title?: string
  description?: string
  resource?: string
  loadPage?: ListLoader<T>
  filters?: readonly FilterDefinition[]
  fixedFilters?: Record<string, string>
  pageSize?: number
  revision?: number
  renderItem?: (item: T) => ReactNode
  columns?: readonly DataColumn<T>[]
  getKey: (item: T) => string
  layout?: "list" | "grid"
  emptyText?: string
  actions?: ReactNode
  className?: string
}

export function FilterInputs({
  definitions,
  values,
  onChange,
}: {
  definitions: readonly FilterDefinition[]
  values: Record<string, string>
  onChange: (key: string, value: string) => void
}) {
  return (
    <FieldGroup className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {definitions.map((filter) =>
        filter.type === "select" ? (
          <SelectField
            key={filter.key}
            label={filter.label}
            value={values[filter.key] ?? ""}
            onChange={(e) => onChange(filter.key, e.target.value)}
            options={[{ value: "", label: "Todos" }, ...filter.options]}
          />
        ) : (
          <TextField
            key={filter.key}
            label={filter.label}
            placeholder={filter.placeholder}
            type={filter.type === "search" ? "search" : filter.type}
            value={values[filter.key] ?? ""}
            onChange={(e) => onChange(filter.key, e.target.value)}
          />
        )
      )}
    </FieldGroup>
  )
}

export function FilterLayout<T>({
  filters = [],
  fixedFilters = {},
  pageSize = 20,
  revision = 0,
  title,
  description,
  actions,
  className,
  ...props
}: Props<T>) {
  const [values, setValues] = useState<Record<string, string>>({})
  const [applied, setApplied] = useState(values)
  useEffect(() => {
    const timeout = window.setTimeout(() => setApplied(values), 250)
    return () => window.clearTimeout(timeout)
  }, [values])
  const query = { ...applied, ...fixedFilters }
  const key = JSON.stringify([props.resource, query, pageSize, revision])
  return (
    <Card className={className}>
      {title || description || actions ? (
        <CardHeader>
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              {title ? <CardTitle>{title}</CardTitle> : null}
              {description ? (
                <CardDescription>{description}</CardDescription>
              ) : null}
            </div>
            {actions}
          </div>
        </CardHeader>
      ) : null}
      <CardContent>
        {filters.length ? (
          <div className="flex flex-col gap-2">
            <FilterInputs
              definitions={filters}
              values={values}
              onChange={(key, value) =>
                setValues((previous) => ({ ...previous, [key]: value }))
              }
            />
            {Object.values(values).some(Boolean) ? (
              <Button
                className="self-end"
                size="sm"
                variant="ghost"
                onClick={() => setValues({})}
              >
                Limpiar filtros
              </Button>
            ) : null}
          </div>
        ) : null}
        <PagedItems key={key} {...props} query={query} pageSize={pageSize} />
      </CardContent>
    </Card>
  )
}

function PagedItems<T>({
  resource,
  loadPage,
  query,
  pageSize,
  renderItem,
  columns,
  getKey,
  layout = "list",
  emptyText,
}: Omit<
  Props<T>,
  | "filters"
  | "fixedFilters"
  | "revision"
  | "title"
  | "description"
  | "actions"
  | "className"
> & { query: Record<string, string>; pageSize: number }) {
  const [items, setItems] = useState<T[]>([])
  const [offset, setOffset] = useState(0)
  const [next, setNext] = useState<number | null>(null)
  const [total, setTotal] = useState(0)
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(true)
  const [retry, setRetry] = useState(0)
  const sentinel = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const controller = new AbortController()
    const loader =
      loadPage ??
      ((
        filters: Record<string, string>,
        start: number,
        limit: number,
        signal: AbortSignal
      ) => getPage<T>(resource!, filters, start, limit, signal))
    loader(query, offset, pageSize, controller.signal)
      .then((page) => {
        if (controller.signal.aborted) return
        setItems((previous) => {
          if (offset === 0) return page.items
          const keys = new Set(previous.map(getKey))
          return [
            ...previous,
            ...page.items.filter((item) => !keys.has(getKey(item))),
          ]
        })
        setTotal(page.total)
        setNext(page.nextOffset)
        setLoading(false)
      })
      .catch((error) => {
        if (!controller.signal.aborted) {
          setError(errorMessage(error))
          setLoading(false)
        }
      })
    return () => controller.abort()
    // The component is keyed by resource, query and revision.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [offset, retry])
  useEffect(() => {
    if (
      loading ||
      next === null ||
      error ||
      !sentinel.current ||
      typeof IntersectionObserver === "undefined"
    )
      return
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setLoading(true)
          setOffset(next)
        }
      },
      {
        root: sentinel.current.closest('[data-slot="scroll-area-viewport"]'),
        rootMargin: "100px",
      }
    )
    observer.observe(sentinel.current)
    return () => observer.disconnect()
  }, [loading, next, error])
  return (
    <>
      <div
        className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground"
        aria-live="polite"
      >
        <span>
          {loading && items.length === 0
            ? "Cargando…"
            : `${items.length} de ${total} registros`}
        </span>
      </div>
      <ScrollArea className="max-h-[65vh] min-h-28 rounded-md [&_[data-slot=scroll-area-viewport]]:max-h-[65vh]">
        {columns && items.length ? (
          <Table>
            <TableHeader>
              <TableRow>
                {columns.map((column) => (
                  <TableHead key={column.key} className={column.className}>
                    {column.header}
                  </TableHead>
                ))}
              </TableRow>
            </TableHeader>
            <TableBody>
              {items.map((item) => (
                <TableRow key={getKey(item)}>
                  {columns.map((column) => (
                    <TableCell key={column.key} className={column.className}>
                      {column.cell(item)}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        ) : (
          <div
            className={
              layout === "grid"
                ? "grid grid-cols-1 gap-3 p-1 sm:grid-cols-2 xl:grid-cols-3"
                : "flex flex-col gap-3 p-1"
            }
          >
            {items.map((item) => (
              <div key={getKey(item)} className="min-w-0">
                {renderItem?.(item)}
              </div>
            ))}
          </div>
        )}
        {loading ? <LoadingList /> : null}
        {!loading && !items.length && !error ? (
          <NoData description={emptyText} />
        ) : null}
        {error ? (
          <Message error>
            {error}
            <Button
              className="mt-2"
              size="sm"
              variant="outline"
              onClick={() => {
                setError("")
                setLoading(true)
                setRetry((r) => r + 1)
              }}
            >
              Reintentar
            </Button>
          </Message>
        ) : null}
        <div ref={sentinel} className="h-1" aria-hidden />
        {next !== null && !error ? (
          <Button
            className="mx-auto my-2 flex"
            variant="outline"
            size="sm"
            disabled={loading}
            onClick={() => {
              setLoading(true)
              setOffset(next)
            }}
          >
            {loading ? <Spinner data-icon="inline-start" /> : null}Cargar más
          </Button>
        ) : null}
      </ScrollArea>
    </>
  )
}
