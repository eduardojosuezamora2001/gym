import {
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
} from "@workspace/ui/components/card"
import {
  Avatar,
  AvatarImage,
  AvatarFallback,
} from "@workspace/ui/components/avatar"
import { Page } from "@/components/layout/page"
import { FilterLayout } from "@/components/shared/filter-layout"
import { crc } from "@/lib/format"
import type { Trainer } from "@/types/domain"

function TrainerCard({ trainer }: { trainer: Trainer }) {
  return (
    <Card className="h-full">
      <CardHeader>
        <Avatar className="size-20">
          <AvatarImage
            src={trainer.foto_url ?? undefined}
            alt={trainer.nombre}
          />
          <AvatarFallback>
            {trainer.nombre
              .split(" ")
              .slice(0, 2)
              .map((n) => n[0])
              .join("")}
          </AvatarFallback>
        </Avatar>
        <CardTitle className="text-2xl font-bold">{trainer.nombre}</CardTitle>
        <CardDescription>
          {trainer.especialidad || "Entrenador Force Gym"}
        </CardDescription>
      </CardHeader>
      <CardContent>
        {trainer.informacion ? <p>{trainer.informacion}</p> : null}
        {trainer.planes_entrenador.map((plan) => (
          <div
            key={plan.id}
            className="flex items-center justify-between gap-2 border-b border-border py-2"
          >
            <span>{plan.titulo}</span>
            <strong>{crc(plan.precio)}</strong>
          </div>
        ))}
      </CardContent>
      <CardFooter>
        <p className="text-xs text-muted-foreground">
          El pago es directo al entrenador.
        </p>
      </CardFooter>
    </Card>
  )
}
export default function TrainersPage() {
  return (
    <Page
      title="Entrenadores"
      description="Encuentra un entrenador y consulta sus planes."
    >
      <FilterLayout<Trainer>
        resource="entrenadores"
        layout="grid"
        filters={[
          {
            key: "q",
            label: "Buscar entrenador",
            type: "search",
            placeholder: "Nombre del entrenador",
          },
        ]}
        getKey={(t) => t.id}
        renderItem={(t) => <TrainerCard trainer={t} />}
      />
    </Page>
  )
}
