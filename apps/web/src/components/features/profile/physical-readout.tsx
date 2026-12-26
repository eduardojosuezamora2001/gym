import { useState } from "react"
import { Line, LineChart, CartesianGrid, XAxis, YAxis } from "recharts"
import {
  ChartContainer,
  ChartTooltip,
  ChartTooltipContent,
} from "@workspace/ui/components/chart"
import {
  Card,
  CardHeader,
  CardTitle,
  CardContent,
  CardDescription,
} from "@workspace/ui/components/card"
import { ActionForm, formValues } from "@/components/shared/action-form"
import { TextField } from "@/components/shared/fields"
import { Message, LoadingList, NoData } from "@/components/shared/feedback"
import { FilterLayout } from "@/components/shared/filter-layout"
import { useRequest } from "@/hooks/use-request"
import { getPage, action } from "@/services/api"
import { formatDate, today } from "@/lib/format"
import type { Measurement, PhysicalProfile, PageResult } from "@/types/domain"

async function loadMeasurements(memberId: string, signal: AbortSignal) {
  const records: Measurement[] = []
  let offset: number | null = 0
  while (offset !== null) {
    const page: PageResult<Measurement> = await getPage<Measurement>(
      "mediciones",
      { miembro_id: memberId },
      offset,
      100,
      signal
    )
    records.push(...page.items)
    offset = page.nextOffset
  }
  return records
}
const chartConfig = { peso_kg: { label: "Peso (kg)", color: "var(--chart-1)" } }
function Stat({ title, value }: { title: string; value: string }) {
  return (
    <Card>
      <CardHeader>
        <CardDescription>{title}</CardDescription>
        <CardTitle className="font-heading text-4xl font-bold tabular-nums">
          {value}
        </CardTitle>
      </CardHeader>
    </Card>
  )
}
export function PhysicalReadout({
  memberId,
  readOnly = false,
}: {
  memberId: string
  readOnly?: boolean
}) {
  const [revision, setRevision] = useState(0)
  const profile = useRequest(
    (signal) =>
      getPage<PhysicalProfile>(
        "perfil",
        { miembro_id: memberId },
        0,
        1,
        signal
      ),
    `profile-${memberId}-${revision}`
  )
  const weights = useRequest(
    (signal) => loadMeasurements(memberId, signal),
    `weights-${memberId}-${revision}`
  )
  const height = profile.data?.items[0]?.altura_cm
  const records = weights.data ?? []
  const current = records[0]?.peso_kg
  const first = records.at(-1)?.peso_kg
  const change =
    current !== undefined && first !== undefined ? current - first : undefined
  const bmi = current && height ? current / (height / 100) ** 2 : undefined
  const chartData = records.toReversed()
  return (
    <div className="flex flex-col gap-5">
      {profile.error || weights.error ? (
        <Message error>{profile.error ?? weights.error}</Message>
      ) : null}
      {profile.loading || weights.loading ? (
        <LoadingList />
      ) : (
        <div className="grid gap-4 sm:grid-cols-3">
          <Stat
            title="Peso actual"
            value={current !== undefined ? `${current} kg` : "—"}
          />
          <Stat
            title="Cambio total"
            value={
              change !== undefined
                ? `${change > 0 ? "+" : ""}${change.toFixed(1)} kg`
                : "—"
            }
          />
          <Stat
            title="IMC orientativo"
            value={bmi !== undefined ? bmi.toFixed(1) : "—"}
          />
        </div>
      )}
      <Card>
        <CardHeader>
          <CardTitle className="text-2xl font-bold uppercase">
            Peso en el tiempo (kg)
          </CardTitle>
          <CardDescription>
            {readOnly
              ? "Seguimiento del cliente."
              : "Registra tus mediciones para observar tu evolución."}
          </CardDescription>
        </CardHeader>
        <CardContent>
          {chartData.length ? (
            <ChartContainer
              config={chartConfig}
              className="h-64 w-full sm:h-80"
            >
              <LineChart
                accessibilityLayer
                data={chartData}
                margin={{ left: 0, right: 12, top: 12, bottom: 10 }}
              >
                <CartesianGrid vertical={false} />
                <XAxis
                  dataKey="fecha"
                  tickFormatter={(v) => formatDate(v)}
                  tickLine={false}
                  axisLine={false}
                  minTickGap={30}
                />
                <YAxis
                  domain={["auto", "auto"]}
                  tickLine={false}
                  axisLine={false}
                  width={44}
                />
                <ChartTooltip
                  content={
                    <ChartTooltipContent
                      labelFormatter={(v) => formatDate(String(v))}
                    />
                  }
                />
                <Line
                  dataKey="peso_kg"
                  type="monotone"
                  stroke="var(--color-peso_kg)"
                  strokeWidth={3}
                  dot={{ r: 4 }}
                />
              </LineChart>
            </ChartContainer>
          ) : (
            <NoData
              title="Sin mediciones"
              description="El gráfico aparecerá al guardar el primer peso."
            />
          )}
        </CardContent>
      </Card>
      {!readOnly ? (
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <CardHeader>
              <CardTitle>Altura</CardTitle>
            </CardHeader>
            <CardContent>
              {!profile.loading ? (
                <ActionForm
                  key={height ?? "new"}
                  submitLabel="Guardar altura"
                  onSubmit={async (data) => {
                    await action("profile", {
                      miembro_id: memberId,
                      ...formValues(data),
                    })
                    setRevision((v) => v + 1)
                  }}
                >
                  <TextField
                    label="Altura (cm)"
                    name="altura_cm"
                    type="number"
                    min={50}
                    max={300}
                    step="0.1"
                    defaultValue={height}
                    required
                  />
                </ActionForm>
              ) : null}
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Registrar peso</CardTitle>
              <CardDescription>
                Una medición por día. Puedes actualizarla.
              </CardDescription>
            </CardHeader>
            <CardContent>
              <ActionForm
                submitLabel="Guardar peso"
                onSubmit={async (data) => {
                  await action("weight", {
                    miembro_id: memberId,
                    ...formValues(data),
                  })
                  setRevision((v) => v + 1)
                }}
              >
                <TextField
                  label="Fecha"
                  name="fecha"
                  type="date"
                  defaultValue={today()}
                  max={today()}
                  required
                />
                <TextField
                  label="Peso (kg)"
                  name="peso_kg"
                  type="number"
                  min={10}
                  max={500}
                  step="0.1"
                  required
                />
              </ActionForm>
            </CardContent>
          </Card>
        </div>
      ) : height ? (
        <Message>Altura registrada: {height} cm</Message>
      ) : null}
      <FilterLayout<Measurement>
        title="Historial de peso"
        resource="mediciones"
        fixedFilters={{ miembro_id: memberId }}
        revision={revision}
        filters={[{ key: "fecha", label: "Fecha", type: "date" }]}
        getKey={(m) => m.id}
        columns={[
          { key: "fecha", header: "Fecha", cell: (m) => formatDate(m.fecha) },
          {
            key: "peso",
            header: "Peso",
            cell: (m) => (
              <strong className="tabular-nums">{m.peso_kg} kg</strong>
            ),
          },
        ]}
      />
    </div>
  )
}
