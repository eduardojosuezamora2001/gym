import { Hono } from "hono"
import { cors } from "hono/cors"
import { HTTPException } from "hono/http-exception"
import { ZodError } from "zod"
import { api } from "./routes/api"
import { clientUrl } from "./config/supabase"

const app = new Hono()
app.use(
  "/api/*",
  cors({
    origin: clientUrl,
    allowHeaders: ["Authorization", "Content-Type"],
    allowMethods: ["GET", "POST", "OPTIONS"],
  })
)

app.get("/", (c) => c.json({ message: "Gym API" }))
app.get("/health", (c) => c.json({ status: "ok" }))
app.route("/api", api)
app.notFound((c) => c.json({ message: "Ruta no encontrada" }, 404))
app.onError((error, c) => {
  if (error instanceof ZodError)
    return c.json(
      { message: error.issues.map((i) => i.message).join(". ") },
      400
    )
  if (error instanceof HTTPException)
    return c.json({ message: error.message }, error.status)
  if (error instanceof SyntaxError)
    return c.json({ message: "Solicitud inválida" }, 400)
  console.error(error instanceof Error ? error.message : "Error de API")
  return c.json(
    {
      message:
        error instanceof Error && error.message.includes("SUPABASE_SECRET_KEY")
          ? error.message
          : "No se pudo completar la operación",
    },
    500
  )
})

export default {
  port: Number(process.env.PORT ?? 3000),
  fetch: app.fetch,
}
