import { Navigate, Outlet, useLocation } from "react-router-dom"
import { useAuth } from "@/components/auth-provider"
import { LoadingList, Message } from "@/components/shared/feedback"
import type { Role } from "@/types/domain"
export const roleHome = (role: Role) =>
  role === "entrenador"
    ? "/entrenador"
    : role === "administrador" || role === "empleado"
      ? "/crm"
      : role === "guarda"
        ? "/entrada"
        : "/membresia"
export function Protected({ roles }: { roles: readonly Role[] }) {
  const auth = useAuth(),
    location = useLocation()
  if (auth.loading) return <LoadingList />
  if (!auth.session)
    return <Navigate to="/login" replace state={{ from: location.pathname }} />
  if (!auth.info)
    return (
      <Message error>{auth.error ?? "Esta cuenta no está habilitada."}</Message>
    )
  if (!roles.includes(auth.info.account.rol))
    return <Navigate to={roleHome(auth.info.account.rol)} replace />
  return <Outlet />
}
