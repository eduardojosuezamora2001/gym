import { useEffect } from "react"
import { Link, useLocation } from "react-router-dom"
import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
} from "@workspace/ui/components/card"
import { Button } from "@workspace/ui/components/button"
import { Badge } from "@workspace/ui/components/badge"
import {
  Alert,
  AlertTitle,
  AlertDescription,
} from "@workspace/ui/components/alert"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  Dumbbell01Icon,
  Calendar03Icon,
  UserGroupIcon,
  Location01Icon,
} from "@hugeicons/core-free-icons"
import { getCatalog } from "@/services/api"
import { useRequest } from "@/hooks/use-request"
import { LoadingList, Message } from "@/components/shared/feedback"
import { crc, days, formatDate, today } from "@/lib/format"
import type { Plan } from "@/types/domain"

const address = "Carr. Esparza - Puntarenas, Esparza, Puntarenas, 06201"
const mapQuery = encodeURIComponent("Force Gym, " + address)
const features = [
  {
    title: "Rutinas guiadas",
    description: "Planes para principiantes, intermedios y avanzados.",
    icon: Dumbbell01Icon,
  },
  {
    title: "A tu ritmo",
    description: "Ajusta tus ejercicios según tu meta.",
    icon: UserGroupIcon,
  },
  {
    title: "Todo en línea",
    description: "Consulta tu membresía y cuándo vence.",
    icon: Calendar03Icon,
  },
]
function PlanCard({ plan }: { plan: Plan }) {
  return (
    <Card className="h-full">
      {plan.imagen_url ? (
        <img
          className="aspect-[16/8] w-full object-cover"
          loading="lazy"
          src={plan.imagen_url}
          alt={plan.titulo}
        />
      ) : null}
      <CardHeader>
        <div className="flex items-center justify-between gap-3">
          <CardTitle className="text-2xl font-bold uppercase">
            {plan.titulo}
          </CardTitle>
          {plan.es_promocion ? <Badge>Promoción</Badge> : null}
        </div>
        <CardDescription>{plan.descripcion}</CardDescription>
      </CardHeader>
      <CardContent>
        <p className="font-heading text-5xl font-bold tabular-nums">
          {crc(plan.precio)}
        </p>
        <p className="text-muted-foreground">
          {plan.cantidad_personas === 1
            ? "1 persona"
            : `${plan.cantidad_personas} personas · ${crc(plan.precio / plan.cantidad_personas)} c/u`}
        </p>
      </CardContent>
    </Card>
  )
}
export default function HomePage() {
  const location = useLocation()
  const { data, error, loading } = useRequest(getCatalog, "catalog")
  useEffect(() => {
    if (location.hash)
      document
        .getElementById(location.hash.slice(1))
        ?.scrollIntoView({ behavior: "smooth" })
  }, [location.hash, data])
  const currentDate = today()
  const closed = data?.cierres.find(
    (c) => c.desde <= currentDate && (!c.hasta || c.hasta > currentDate)
  )
  const weekday = new Date(currentDate + "T00:00:00Z").getUTCDay()
  const holiday = data?.feriados.find((h) => h.fecha === currentDate)
  const currentSchedule =
    holiday ?? data?.horarios.find((h) => h.dia === weekday)
  return (
    <div className="flex flex-col gap-12 md:gap-16">
      <section className="gym-hero rounded-3xl border-t-[8px] border-primary px-6 py-14 sm:px-12 md:py-20">
        <div className="flex max-w-3xl flex-col items-start gap-6">
          <p className="text-base font-semibold tracking-wider uppercase">
            Tu primer día empieza aquí
          </p>
          <h1 className="font-heading text-[clamp(3.8rem,10vw,8.5rem)] leading-[.87] font-bold uppercase">
            Más fuerte
            <br />
            <span className="gym-hero-accent">que ayer</span>
          </h1>
          <p className="max-w-md text-xl leading-relaxed">
            No necesitas estar en forma para empezar. Solo necesitas empezar.
          </p>
          <div className="flex flex-wrap gap-3">
            <Button
              size="lg"
              render={<a href="#inscripcion" />}
              nativeButton={false}
            >
              Cómo inscribirme
            </Button>
            <Button
              size="lg"
              variant="outline"
              render={<Link to="/rutinas" />}
              nativeButton={false}
            >
              Ver rutinas
            </Button>
          </div>
        </div>
      </section>
      {closed ? (
        <Alert>
          <AlertTitle>Gimnasio cerrado temporalmente</AlertTitle>
          <AlertDescription>
            {closed.motivo}{" "}
            {closed.hasta
              ? `Reapertura: ${formatDate(closed.hasta)}`
              : "Hasta nuevo aviso."}
          </AlertDescription>
        </Alert>
      ) : null}
      <div className="grid gap-4 md:grid-cols-3">
        {features.map((f) => (
          <Card key={f.title}>
            <CardHeader>
              <HugeiconsIcon icon={f.icon} className="size-7 text-primary" />
              <CardTitle className="text-xl font-bold uppercase">
                {f.title}
              </CardTitle>
              <CardDescription>{f.description}</CardDescription>
            </CardHeader>
          </Card>
        ))}
      </div>
      <section id="planes" className="flex scroll-mt-6 flex-col gap-5">
        <h2 className="font-heading text-5xl font-bold uppercase">
          Elige tu plan
        </h2>
        {loading ? <LoadingList /> : null}
        {error ? <Message error>{error}</Message> : null}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data?.planes
            .slice()
            .sort(
              (a, b) =>
                Number(a.es_promocion) - Number(b.es_promocion) ||
                b.duracion_dias - a.duracion_dias ||
                a.cantidad_personas - b.cantidad_personas
            )
            .map((plan) => (
              <PlanCard key={plan.id} plan={plan} />
            ))}
        </div>
      </section>
      <section
        id="inscripcion"
        className="grid scroll-mt-6 gap-5 lg:grid-cols-2"
      >
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-bold uppercase">
              Inscríbete en el gimnasio
            </CardTitle>
            <CardDescription>
              Empieza a entrenar presencialmente.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ol className="flex list-inside list-decimal flex-col gap-3 text-base">
              <li>
                Ven con tu nombre, apellidos y teléfono. El correo es opcional.
              </li>
              <li>Recibe tu código de acceso de 6 dígitos al instante.</li>
              <li>
                Selecciona tu plan y paga en efectivo, SINPE Móvil o tarjeta.
              </li>
            </ol>
            <Button
              className="self-start"
              render={
                <a
                  href="https://wa.me/50661499911"
                  target="_blank"
                  rel="noreferrer"
                />
              }
              nativeButton={false}
            >
              Consultar por WhatsApp
            </Button>
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="text-3xl font-bold uppercase">
              Horario
            </CardTitle>
            {currentSchedule ? (
              <CardDescription>
                Hoy · {holiday?.descripcion ?? days[weekday]} ·{" "}
                {closed || currentSchedule.cerrado
                  ? "Cerrado"
                  : `${currentSchedule.apertura?.slice(0, 5)} – ${currentSchedule.cierre?.slice(0, 5)}`}
              </CardDescription>
            ) : null}
          </CardHeader>
          <CardContent>
            {data?.horarios
              .slice()
              .sort((a, b) => (a.dia || 7) - (b.dia || 7))
              .map((h) => (
                <div
                  key={h.id}
                  className="flex justify-between gap-4 border-b border-border py-2 text-base"
                >
                  <span>{days[h.dia]}</span>
                  <span className="font-medium">
                    {h.cerrado
                      ? "Cerrado"
                      : `${h.apertura?.slice(0, 5)} – ${h.cierre?.slice(0, 5)}`}
                  </span>
                </div>
              ))}
            {data?.feriados.map((h) => (
              <div key={h.id} className="flex justify-between gap-4 text-sm">
                <span>
                  {formatDate(h.fecha)} · {h.descripcion}
                </span>
                <span>
                  {h.cerrado
                    ? "Cerrado"
                    : `${h.apertura?.slice(0, 5)} – ${h.cierre?.slice(0, 5)}`}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      </section>
      <section className="flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="font-heading text-5xl font-bold uppercase">
            ¿Dónde estamos?
          </h2>
          <Button
            variant="outline"
            render={
              <a
                href={`https://www.google.com/maps/search/?api=1&query=${mapQuery}`}
                target="_blank"
                rel="noreferrer"
              />
            }
            nativeButton={false}
          >
            <HugeiconsIcon icon={Location01Icon} data-icon="inline-start" />
            Abrir en Google Maps
          </Button>
        </div>
        <Card>
          <CardContent>
            <iframe
              title="Ubicación de Force Gym en Esparza"
              loading="lazy"
              className="h-72 w-full rounded-lg border-0"
              src={`https://maps.google.com/maps?q=${mapQuery}&output=embed`}
            />
            <p>{address}</p>
          </CardContent>
        </Card>
      </section>
    </div>
  )
}
