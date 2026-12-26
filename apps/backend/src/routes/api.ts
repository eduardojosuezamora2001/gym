import { Hono } from "hono"
import { authenticate } from "../middlewares/auth"
import { catalog, session, list, action } from "../controllers/api"
import type { ApiContext } from "../types/context"
export const api = new Hono<ApiContext>()
api.get("/catalog", catalog)
api.get("/session", authenticate, session)
api.get("/data/:resource", authenticate, list)
api.post("/actions/:action", authenticate, action)
